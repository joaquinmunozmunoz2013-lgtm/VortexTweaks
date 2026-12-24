const execFile=require('util').promisify(require('child_process').execFile);
async function release(run=execFile,{automatic=false}={}){
  const processSelection=automatic
    ? `$session=(Get-Process -Id $PID).SessionId; $protected='^(system|idle|registry|csrss|wininit|winlogon|services|lsass|smss|dwm|explorer|svchost|audiodg|taskhostw|powershell|pwsh|VortexTweaks|ultimateTweaks|Roblox.*|Fortnite.*|RocketLeague|VALORANT.*|cs2|javaw|Minecraft.*|League.*|obs.*|TikTok.*|Streamlabs.*|Discord.*|chrome|msedge|firefox|brave|steam.*|EpicGamesLauncher)$'; Get-Process | Where-Object { $_.SessionId -eq $session -and $_.MainWindowHandle -eq 0 -and $_.WorkingSet64 -ge 128MB -and $_.ProcessName -notmatch $protected } | Sort-Object WorkingSet64 -Descending | Select-Object -First 4`
    : 'Get-Process';
  const script=`Add-Type @"\nusing System; using System.Diagnostics; using System.Runtime.InteropServices; public static class RamTools { [DllImport("psapi.dll")] public static extern bool EmptyWorkingSet(IntPtr hProcess); }\n"@; $n=0; & { ${processSelection} } | ForEach-Object { try { if([RamTools]::EmptyWorkingSet($_.Handle)){$n++} } catch {} }; Write-Output $n`;
  const result=await run('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',script],{windowsHide:true,timeout:30000});
  return {processes:Number(String(result.stdout||'0').trim())||0};
}
module.exports={release};
