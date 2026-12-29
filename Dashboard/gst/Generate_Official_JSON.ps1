$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
$d = New-Object System.Windows.Forms.OpenFileDialog
$d.Filter = 'Filled GST utility (*.xlsm)|*.xlsm'
$d.Title = 'Select the filled GST utility downloaded from Balaji NextGen GST'
$d.InitialDirectory = Join-Path $env:USERPROFILE 'Downloads'
if ($d.ShowDialog() -ne 'OK') { return }
if ([System.Windows.Forms.MessageBox]::Show('Confirm this is a trusted official utility filled for the correct GSTIN and FY. Excel may show official validation or save dialogs. Continue?','Official JSON','YesNo') -ne 'Yes') { return }
$excel = $null; $book = $null
try {
 $excel = New-Object -ComObject Excel.Application
 $excel.Visible = $true
 $excel.DisplayAlerts = $true
 $excel.AutomationSecurity = 2
 $book = $excel.Workbooks.Open($d.FileName,0,$false)
 $names = @($book.Worksheets | ForEach-Object {$_.Name})
 if ($names -contains 'PT II (5)') { $macro = 'Export_JSON' } else { $macro = 'Export_JSON.Export_JSON' }
 $excel.CalculateFull()
 $book.Save()
 $excel.Run("'" + $book.Name.Replace("'","''") + "'!" + $macro)
 Write-Host 'Official export routine returned. Verify the utility validation result and locate the JSON it saved. No filing has been performed.'
} catch { Write-Warning $_.Exception.Message; Write-Host 'Use the official utility Generate JSON button if the macro is blocked or needs review.' }
finally { if ($excel) { $excel.Visible = $true }; if ($book) { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($book) }; if ($excel) { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($excel) } }
