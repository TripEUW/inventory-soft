<#
  Instala el agente OCS Web como tarea programada que se ejecuta al iniciar el equipo.
  Uso (como administrador):
    .\instalar-agente.ps1 -Servidor http://servidor:3300 -Token ocs_xxx -Grupo "Administración"
#>
param(
  [Parameter(Mandatory=$true)][string]$Servidor,
  [Parameter(Mandatory=$true)][string]$Token,
  [string]$Grupo = "",
  [int]$IntervaloMin = 60
)

$destino = "C:\Program Files\OCSWebAgent"
New-Item -ItemType Directory -Force -Path $destino | Out-Null
Copy-Item "$PSScriptRoot\agent.js" "$destino\agent.js" -Force

$cfg = @{ servidor = $Servidor; token = $Token; grupo = $Grupo; intervalo_min = $IntervaloMin } | ConvertTo-Json
Set-Content -Path "$destino\config.json" -Value $cfg -Encoding UTF8

# Comprobar Node.js
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Error "Node.js no está instalado. Instálalo antes de continuar."; exit 1 }

$accion = New-ScheduledTaskAction -Execute $node -Argument "`"$destino\agent.js`" --config `"$destino\config.json`" --daemon"
$disparo = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName "OCSWebAgent" -Action $accion -Trigger $disparo -Principal $principal -Force | Out-Null

Write-Host "Agente instalado en $destino y programado al inicio del equipo."
Write-Host "Prueba manual: node `"$destino\agent.js`" --config `"$destino\config.json`""
