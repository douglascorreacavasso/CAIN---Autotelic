[Setup]
AppId=CAIN-Autotelic-Percepcao
AppName=CAIN Autotelic - Percepcao DINOv2
AppVersion=2.0.0-alpha.2
AppPublisher=Douglas Correa Cavasso
DefaultDirName={%USERPROFILE}\.cain-autotelic\models
DisableDirPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\release-models
OutputBaseFilename=CAIN-Percepcao-Setup-x64
Compression=lzma2
SolidCompression=yes
[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
[Files]
Source: "..\dist\CAIN-Percepcao\*"; DestDir: "{app}\perception"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\model-build\dinov2-small-int8.onnx"; DestDir: "{app}"; Flags: ignoreversion
