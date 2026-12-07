Set sh = CreateObject("WScript.Shell")
d = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = d
sh.Run "cmd /c """"" & d & "\connector.cmd"" >> """ & d & "\connector.log"" 2>&1""", 0, False
