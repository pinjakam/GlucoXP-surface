# Build the backend images in Rahti and apply the manifests.
# Requires: oc login, and an existing project selected with oc project.
$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $root

oc whoami | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw "Log in to Rahti first: oc login <cluster-url>"
}

$project = (oc project -q).Trim()
Write-Host "Using Rahti project $project"

function Ensure-Build($name) {
  $existing = oc get bc $name --ignore-not-found -o name
  if (-not $existing) {
    oc new-build --name=$name --binary --strategy=docker
    if ($LASTEXITCODE -ne 0) {
      throw "Could not create BuildConfig $name"
    }
  }
}

function Start-ImageBuild($name, $dir) {
  Write-Host "Building $name from $dir"
  oc start-build $name --from-dir=$dir --follow --wait
  if ($LASTEXITCODE -ne 0) {
    throw "Build failed for $name"
  }
}

Ensure-Build "auth-service"
Ensure-Build "glucose-service"
Ensure-Build "stats-service"
Ensure-Build "gateway"

Start-ImageBuild "auth-service" "services/auth-service"
Start-ImageBuild "glucose-service" "services/glucose-service"
Start-ImageBuild "stats-service" "services/stats-service"
Start-ImageBuild "gateway" "gateway"

$existingSecret = oc get secret glucoxp-secrets --ignore-not-found -o name
if (-not $existingSecret) {
  $jwt = -join ((48..57 + 65..90 + 97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
  $dbPassword = -join ((48..57 + 65..90 + 97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ })
  oc create secret generic glucoxp-secrets `
    --from-literal=JWT_SECRET=$jwt `
    --from-literal=POSTGRES_PASSWORD=$dbPassword `
    --from-literal=AUTH_DATABASE_URL="postgresql://glucoxp:${dbPassword}@postgres-users:5432/auth" `
    --from-literal=GLUCOSE_DATABASE_URL="postgresql://glucoxp:${dbPassword}@postgres-glucose:5432/glucose"
}

oc apply -k deploy/rahti

$registry = "image-registry.openshift-image-registry.svc:5000/$project"
oc set image deployment/auth-service "auth-service=$registry/auth-service:latest"
oc set image deployment/glucose-service "glucose-service=$registry/glucose-service:latest"
oc set image deployment/stats-service "stats-service=$registry/stats-service:latest"
oc set image deployment/gateway "gateway=$registry/gateway:latest"

oc rollout status deployment/postgres-users --timeout=180s
oc rollout status deployment/postgres-glucose --timeout=180s
oc rollout status deployment/auth-service --timeout=180s
oc rollout status deployment/glucose-service --timeout=180s
oc rollout status deployment/stats-service --timeout=180s
oc rollout status deployment/gateway --timeout=180s

$hostName = (oc get route gateway -o jsonpath="{.spec.host}").Trim()
Write-Host "Gateway: https://$hostName/health"
