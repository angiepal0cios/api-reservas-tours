# Construye y despliega la API en AWS con SAM.
# Lee la clave JWT de .env.aws (que no se sube a Git) para no escribirla en la terminal.
# Uso: .\deploy.ps1            (CORS abierto)
#      .\deploy.ps1 -AllowedOrigin https://xxxx.cloudfront.net
param(
  [string]$AllowedOrigin = '*',
  [string]$StackName = 'reservas-tours',
  [string]$Region = 'us-east-2'
)
# Sin ErrorActionPreference=Stop: SAM escribe su progreso en stderr y PowerShell 5.1 lo trataría como error.
# Los fallos se detectan con $LASTEXITCODE.

$envFile = Join-Path $PSScriptRoot '.env.aws'
if (-not (Test-Path $envFile)) { throw 'Falta .env.aws con JWT_SECRET.' }
$jwtLine = Get-Content $envFile | Where-Object { $_ -like 'JWT_SECRET=*' } | Select-Object -First 1
if (-not $jwtLine) { throw 'No encontré JWT_SECRET en .env.aws.' }
$jwtSecret = $jwtLine.Substring('JWT_SECRET='.Length)

sam build
if ($LASTEXITCODE -ne 0) { throw 'Falló sam build.' }

sam deploy `
  --stack-name $StackName `
  --region $Region `
  --resolve-s3 `
  --capabilities CAPABILITY_IAM `
  --no-confirm-changeset `
  --no-fail-on-empty-changeset `
  --parameter-overrides "JwtSecret=$jwtSecret" "AllowedOrigin=$AllowedOrigin"
if ($LASTEXITCODE -ne 0) { throw 'Falló sam deploy.' }

aws cloudformation describe-stacks --stack-name $StackName --region $Region `
  --query "Stacks[0].Outputs[].[OutputKey,OutputValue]" --output table
