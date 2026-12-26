# Windows PowerShell. Offline temp cues only, no network or cloned voices.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$engine = [Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]::new()
$streamType = [Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Write-VoiceCue([string]$name,[string]$text,[string]$voice,[double]$rate){
  $engine.Voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object DisplayName -eq "Microsoft $voice" | Select-Object -First 1
  $engine.Options.SpeakingRate = $rate
  $job = $asTask.MakeGenericMethod($streamType).Invoke($null,@($engine.SynthesizeTextToStreamAsync($text)))
  $job.Wait()
  $stream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($job.Result)
  $file = [IO.File]::Create((Join-Path $PSScriptRoot "../audio/$name.wav"))
  try { $stream.CopyTo($file) } finally { $file.Close(); $stream.Dispose(); $job.Result.Dispose() }
}
Write-VoiceCue 'three' '三。' 'Yaoyao' 1.03
Write-VoiceCue 'two' '二。' 'Yaoyao' 1.03
Write-VoiceCue 'one' '一。' 'Yaoyao' 1.03
Write-VoiceCue 'freeze' '木头人。' 'Yaoyao' 1.14
Write-VoiceCue 'laugh' '嘿嘿，嘿嘿嘿。' 'Kangkang' 1.18
$engine.Dispose()
