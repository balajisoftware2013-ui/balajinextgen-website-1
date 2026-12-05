SMART TALLYSYNC - EASY SETUP (Windows)

1. Keep this whole folder on your PC (for example in Documents). Do not run it from inside the zip.
2. Double-click  Setup_Tally_Sync.bat  (one time). It installs what is needed, puts a
   "Smart TallySync" icon on your Desktop and makes it start with Windows.
3. In Tally (one time): F1 Help > Settings > Connectivity > Client/Server configuration
   TallyPrime acts as: Both     Port: 9000     then restart Tally and open your company.
4. From now on just double-click the "Smart TallySync" icon. The page opens already connected.

Notes
- Always open the page from the icon (address http://127.0.0.1:7070/). Do not use a saved copy or a website link.
- Settings saved earlier in another address are not carried over; set the rules once again here.
- Start_Tally_Connector.bat shows the connector window if you ever need to see messages.


NEW: MIS REPORTS AND COMPANY PICKER (Dec 2026)
- Home page and MIS page now show a "Tally company (open in Tally now)" list. Pick the company there to change it.
  If the name typed in the box is not open in Tally you get a red warning. The app never switches company by itself.
  To use a company that is not in the list: open it in Tally (Select Company), then press "Refresh list".
- Sidebar > MIS Reports (or the Home tile): choose period, tick reports, press "Generate MIS now".
  Sales, Purchase, Profit, Petty cash (month-wise and head-wise), Expenses, Cash and bank, Receivable / Payable.
- Buttons after generating: Excel (totals, growth %, balances are live formulas), HTML report, Print / Save as PDF,
  Email summary, WhatsApp summary, Share file. Email and WhatsApp carry the summary text; attach the downloaded file.
- Replace the old tally-sync-pro.html (and the copy on your website, if you host one) with this one.
