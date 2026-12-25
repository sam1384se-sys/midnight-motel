; Midnight Motel - Windows installer (per user, needs no administrator)
Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
Name "Midnight Motel"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Midnight Motel"
InstallDirRegKey HKCU "Software\MidnightMotel" "dir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
BrandingText "Saman Asekhi"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\MidnightMotel"
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_WELCOMEFINISHPAGE_BITMAP "${SIDE}"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "${SIDE}"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\Midnight Motel.exe"
!define MUI_FINISHPAGE_RUN_TEXT $(RUN)
!define MUI_LANGDLL_ALLLANGUAGES
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Farsi"
!insertmacro MUI_LANGUAGE "English"
LangString RUN ${LANG_FARSI} "بازی رو همین الان اجرا کن"
LangString RUN ${LANG_ENGLISH} "Start the game now"
LangString OLDW ${LANG_FARSI} "این بازی ویندوز ۱۰ یا ۱۱ (۶۴ بیتی) لازم داره."
LangString OLDW ${LANG_ENGLISH} "This game needs 64-bit Windows 10 or 11."
LangString BUSY ${LANG_FARSI} "بازی بازه. اول ببندش، بعد OK رو بزن."
LangString BUSY ${LANG_ENGLISH} "The game is running. Close it, then press OK."
LangString SAVES ${LANG_FARSI} "ذخیره‌های بازی هم پاک بشن؟"
LangString SAVES ${LANG_ENGLISH} "Delete the saved games too?"
VIProductVersion "1.5.0.0"
VIAddVersionKey /LANG=0 "ProductName" "Midnight Motel"
VIAddVersionKey /LANG=0 "CompanyName" "Saman Asekhi"
VIAddVersionKey /LANG=0 "FileDescription" "Midnight Motel setup"
VIAddVersionKey /LANG=0 "LegalCopyright" "Saman Asekhi"
VIAddVersionKey /LANG=0 "FileVersion" "1.5.0"
Function .onInit
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_OK|MB_ICONSTOP "$(OLDW)" /SD IDOK
    Abort
  ${EndIf}
  ${IfNot} ${Silent}
    !insertmacro MUI_LANGDLL_DISPLAY
  ${EndIf}
FunctionEnd
; the exe cannot be opened for writing while the game runs
!macro WAITCLOSED
  retry:
  IfFileExists "$INSTDIR\Midnight Motel.exe" 0 free
  ClearErrors
  FileOpen $0 "$INSTDIR\Midnight Motel.exe" a
  IfErrors 0 closed
  MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "$(BUSY)" /SD IDCANCEL IDOK retry
  Abort
  closed:
  FileClose $0
  free:
!macroend
Section "game"
  !insertmacro WAITCLOSED
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\MidnightMotel" "dir" "$INSTDIR"
  CreateShortcut "$DESKTOP\Midnight Motel.lnk" "$INSTDIR\Midnight Motel.exe"
  CreateDirectory "$SMPROGRAMS\Midnight Motel"
  CreateShortcut "$SMPROGRAMS\Midnight Motel\Midnight Motel.lnk" "$INSTDIR\Midnight Motel.exe"
  CreateShortcut "$SMPROGRAMS\Midnight Motel\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "${UN}" "DisplayName" "Midnight Motel"
  WriteRegStr HKCU "${UN}" "DisplayVersion" "1.5.0"
  WriteRegStr HKCU "${UN}" "Publisher" "Saman Asekhi"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\Midnight Motel.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${UN}" "InstallLocation" "$INSTDIR"
  WriteRegDWORD HKCU "${UN}" "NoModify" 1
  WriteRegDWORD HKCU "${UN}" "NoRepair" 1
  WriteRegDWORD HKCU "${UN}" "EstimatedSize" ${KB}
SectionEnd
Function un.onInit
FunctionEnd
Section "Uninstall"
  !insertmacro WAITCLOSED
  ; only what the installer put here is removed, never the whole folder blindly
  !include "${FILES}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\Midnight Motel.lnk"
  Delete "$SMPROGRAMS\Midnight Motel\Midnight Motel.lnk"
  Delete "$SMPROGRAMS\Midnight Motel\Uninstall.lnk"
  RMDir "$SMPROGRAMS\Midnight Motel"
  DeleteRegKey HKCU "${UN}"
  DeleteRegKey HKCU "Software\MidnightMotel"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "$(SAVES)" /SD IDNO IDNO keep
  RMDir /r "$APPDATA\Midnight Motel"
  keep:
SectionEnd
