"""Local Tally bridge. Python 3 standard library only."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
import tkinter as tk
from tkinter import messagebox
import threading, queue

ALLOWED={'https://balajinextgen.in','https://www.balajinextgen.in'}
requests=queue.Queue()
class Bridge(BaseHTTPRequestHandler):
    def allowed(self):
        return self.headers.get('Origin') in ALLOWED and self.headers.get('Host') in ('127.0.0.1:9001','localhost:9001')
    def reply(self,status,body):
        self.send_response(status)
        if self.allowed():
            self.send_header('Access-Control-Allow-Origin',self.headers['Origin'])
            self.send_header('Vary','Origin')
            self.send_header('Access-Control-Allow-Private-Network','true')
        self.send_header('Content-Type','text/plain; charset=utf-8');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
    def do_OPTIONS(self):
        if not self.allowed(): return self.reply(403,b'Origin not allowed')
        self.send_response(204);self.send_header('Access-Control-Allow-Origin',self.headers['Origin']);self.send_header('Vary','Origin');self.send_header('Access-Control-Allow-Methods','POST, OPTIONS');self.send_header('Access-Control-Allow-Headers','Content-Type');self.send_header('Access-Control-Allow-Private-Network','true');self.end_headers()
    def do_POST(self):
        if not self.allowed() or self.path!='/': return self.reply(403,b'Forbidden')
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=8*1024*1024: return self.reply(413,b'Invalid size')
            data=self.rfile.read(n)
            if b'<!' in data: return self.reply(400,b'Unsupported XML declaration')
            root=ET.fromstring(data); action=(root.findtext('./HEADER/TALLYREQUEST') or '').strip().lower()
            if root.tag!='ENVELOPE': return self.reply(400,b'Invalid envelope')
            # Only automatic read allowed is the existing dashboard company discovery.
            if action=='export':
                if root.findtext('./HEADER/ID')!='List of Companies': return self.reply(403,b'Only company discovery supported')
                data=COMPANIES
            elif action in ('import','import data'):
                company=root.findtext('.//SVCURRENTCOMPANY') or ''
                if not company.strip(): return self.reply(400,b'Company required')
                answer=queue.Queue(1);requests.put((company,answer))
                try: approved=answer.get(timeout=90)
                except queue.Empty: approved=False
                if not approved:return self.reply(403,b'Local operator did not approve import')
            else:return self.reply(403,b'Unsupported action')
            with urlopen(Request('http://127.0.0.1:9000/',data=data,headers={'Content-Type':'text/xml; charset=utf-8'}),timeout=60) as r:
                body=r.read(8*1024*1024+1)
            if len(body)>8*1024*1024:return self.reply(502,b'Response too large; verify Tally before retry')
            self.reply(200,body)
        except Exception as e:self.reply(502,('No confirmed Tally response; check Day Book before retry. '+str(e)).encode())
COMPANIES=b'<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>List of Companies</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES><TDL><TDLMESSAGE><COLLECTION NAME="List of Companies" ISMODIFY="No"><TYPE>Company</TYPE><FETCH>NAME</FETCH></COLLECTION></TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>'
def main():
    root=tk.Tk();root.title('Balaji NextGen | Tally Connect');root.geometry('480x200')
    tk.Label(root,text='BNX Tally Connect',font=('Arial',20,'bold')).pack(pady=15)
    tk.Label(root,text='Connector: 127.0.0.1:9001\nTally: 127.0.0.1:9000\nKeep this window open. Imports require local approval.').pack()
    server=HTTPServer(('127.0.0.1',9001),Bridge)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    def poll():
        try:
            company,answer=requests.get_nowait();answer.put(messagebox.askyesno('Approve Tally import','Allow the ERP import into company:\n'+company+'?\nVerify the company and ERP preview before approving.'))
        except queue.Empty:pass
        root.after(250,poll)
    root.after(250,poll);root.mainloop()
if __name__=='__main__':main()
