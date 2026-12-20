[Setup]
AppId=CAIN-Autotelic
AppName=CAIN Autotelic
AppVersion=2.0.0-alpha.14
AppPublisher=Douglas Correa Cavasso
DefaultDirName={localappdata}\Programs\CAIN Autotelic
DefaultGroupName=CAIN Autotelic
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\release
OutputBaseFilename=CAIN-Autotelic-Setup-x64
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
SetupIconFile=..\build\cain.ico
UninstallDisplayIcon={app}\CAIN-Autotelic.exe
CloseApplications=yes
[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
[Files]
Source: "..\dist\CAIN-Autotelic\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\build\MicrosoftEdgeWebview2Setup.exe"; Flags: dontcopy
[Icons]
Name: "{group}\CAIN Autotelic"; Filename: "{app}\CAIN-Autotelic.exe"
Name: "{userdesktop}\CAIN Autotelic"; Filename: "{app}\CAIN-Autotelic.exe"
[Run]
Filename: "{app}\CAIN-Autotelic.exe"; Description: "Abrir CAIN Autotelic"; Flags: nowait postinstall skipifsilent
[Code]
function RuntimePresent(): Boolean;
var V: String;
begin
  Result := (RegQueryStringValue(HKLM32, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', V) and (V <> '') and (V <> '0.0.0.0')) or
    (RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', V) and (V <> '') and (V <> '0.0.0.0'));
end;
function PrepareToInstall(var NeedsRestart: Boolean): String;
var Code: Integer;
begin
  Result := '';
  if not RuntimePresent() then begin
    WizardForm.StatusLabel.Caption := 'Instalando Microsoft WebView2...';
    ExtractTemporaryFile('MicrosoftEdgeWebview2Setup.exe');
    if not Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebview2Setup.exe'), '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, Code) then
      Result := 'Nao foi possivel iniciar a instalacao do WebView2.'
    else if (Code <> 0) or (not RuntimePresent()) then
      Result := 'WebView2 nao instalado. Verifique sua conexao e tente novamente.';
  end;
end;
