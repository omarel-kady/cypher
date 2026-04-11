# Create Desktop Shortcut for Vibe Coding
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $shShell.CreateShortcut("$env:USERPROFILE\Desktop\Vibe Coding.lnk")
$Shortcut.TargetPath = "D:\cypher\Vibe-Coding.bat"
$Shortcut.WorkingDirectory = "D:\cypher"
$Shortcut.IconLocation = "D:\cypher\cypher-frontend\public\favicon.ico"
$Shortcut.Description = "Start Cypher project with VS Code, Claude, and dev server"
$Shortcut.Save()

Write-Host "Desktop shortcut created: Vibe Coding.lnk"
