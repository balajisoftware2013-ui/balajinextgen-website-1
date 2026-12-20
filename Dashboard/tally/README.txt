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

NEW (Dec 2026): QUICK POST, LEDGERS, PHONE
Quick post (sidebar, or Home tile): fill a simple sheet, upload it, the app makes the Dr / Cr entries and posts them.
  Purchase bills : Date | Supplier | Bill No | Bill | Items Head          -> Dr item head, Cr supplier (Purchase voucher)
  Petty cash     : Date | Paid To | Account Head | Description | Amount   -> Payment: Dr head, Cr Petty Cash
                   Type = Received (or Paid To = Main Cash)                -> Contra: Dr Petty Cash, Cr Main Cash (needs an Amount)
  Dr / Cr lines  : Voucher No | Date | Ledger | Amount | Dr/Cr | Type | Narration (your Tally-format sheets)
  Use "Download template for this type" for a ready sheet. Your own layouts are recognised too.
  Ledger names not found in Tally: choose a ledger, create it, or skip. Choices are remembered. Posted entries are never posted twice.
  Messages are in plain words. "Show technical details" at the bottom keeps Tally's exact reply.
Ledgers: view by Tally group, statement for any ledger, Excel for a ledger, a group, or everything.
Use on phone: Sidebar > Use on phone > Turn on. Phone and computer on the same Wi-Fi. Open the address shown, enter the PIN once.
  The phone can use everything: reports, ledgers, statements, Quick post and posting to Tally (Dec 2026 update).
  To make the phone view-only again, untick "Phone can post entries" in Use on phone (on the computer).
  Keep the computer on with Tally open. Windows may ask once to allow Node.js on Private networks.

PURCHASE: DIFFERENCE AND GST (restaurant input credit)
  Optional columns: Difference (round off), CGST, SGST, IGST. Bill is the total payable; GST is inside Bill.
  Input GST treatment (shown after upload):
    Claim input credit        : Dr item head, Dr Input CGST/SGST/IGST, Cr supplier.
    Restaurant, add to cost   : no input credit. GST is added to the item head (Dr head = taxable + GST).
    Restaurant, reverse       : books Input GST, then one Journal per month: Dr Input GST Reversed, Cr Input CGST/SGST/IGST.
  Confirm the treatment with your CA before using it for filing.

FIXES (Dec 2026)
TICK ALL / REPOST
  Easy mode (Step 3 and 4) and Quick post now have a "Tick all" box in the table header and above the table.
  Type buttons (Purchase, Payment, Bank charges, Journal ...) tick or untick that whole type.
  "Post ticked" and "Repost ticked" are always visible (Repost was hidden in More actions before).
  "Show already-posted rows" and a red "N rows are hidden" notice with "Show hidden rows" - nothing stays hidden by surprise.
  Quick post: every row has a tick box. Repost sends ticked entries again even if they are already in Tally
  (delete the old vouchers in Tally Day Book first, or you get duplicates).
TALLY NOT CONNECTING ON ANOTHER COMPUTER
  The connector now checks that a port really is Tally (some PCs have another program on port 9000 - it was wrongly used before).
  On Windows it asks which port the Tally program itself is listening on, and also tries IPv6 and the PC network address.
  The first screen now says the real reason (connector not running / Tally not open / Tally port switched off / no company open)
  and connects by itself as soon as Tally is ready - no need to press Try again.
  Open_TallySync.bat waits until the connector is really up before opening the page.
  New: Diagnose_Tally.bat - double-click it on the other computer and it prints exactly what is wrong.
  connector.log (same folder) keeps the connector messages when it starts hidden.


MIS EXCEL (Dec 2026): the Excel file now has a proper format on every sheet - title, orange header row, borders, red negative numbers,
  highlighted TOTAL rows, wrapped key points. Totals stay live formulas. Send it with the Share file button (WhatsApp / email / any app on a phone),
  or download it and attach it. Needs internet once to load the Excel styling library.

PHONE MENU AND HOME SCREEN (Dec 2026)
  On the phone the left menu is the same as on the computer: tap the menu button (top left) to open it, tap an item to go there, tap outside to close.
  Add to Home screen: in the phone browser menu choose "Add to Home screen" for a TallySync icon. (Over plain Wi-Fi addresses some phones add a shortcut instead of a full app; it still opens the same page.)

PHONE CANNOT CONNECT? (Dec 2026)
  1) Same Wi-Fi on phone and computer (not guest Wi-Fi, no VPN). 2) On the phone open http://<address>:7071/ping - it must say ok.
  3) If it does not load: double-click Allow_Phone_Access.bat once on the computer (it opens port 7071 in Windows Firewall for your own network only).
  4) Use the first address listed under Use on phone (the real Wi-Fi address; virtual adapters are hidden).
  Open the page by typing the address on the phone - do not use the website link or a saved copy.
