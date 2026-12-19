; Only close this installed executable and retire its legacy screensaver selection.
!macro VibeCloseInstalledHost Binary
  ${If} ${FileExists} "$INSTDIR\${Binary}"
    ${If} ${FileExists} "$INSTDIR\Atmos.scr"
      nsExec::ExecToLog '"$INSTDIR\${Binary}" --screensaver-stop'
      Pop $0
      ${If} $0 != 0
        Abort "Legacy Vibe Wallpaper screensaver could not close safely."
      ${EndIf}
      nsExec::ExecToLog '"$INSTDIR\${Binary}" --screensaver-unregister'
      Pop $0
      ${If} $0 != 0
        Abort "Legacy Vibe Wallpaper screensaver selection could not be restored safely."
      ${EndIf}
    ${EndIf}
    nsExec::ExecToLog '"$INSTDIR\${Binary}" --quit'
    Pop $0
    ${If} $0 != 0
      Abort "Vibe Wallpaper could not close safely. Exit Vibe Wallpaper and run the installer again."
    ${EndIf}
  ${EndIf}
!macroend

; 0.7.38/39 used the Vibe directory but the Atmos filename.
!macro NSIS_HOOK_PREINSTALL
  !insertmacro VibeCloseInstalledHost "vibe-wallpaper.exe"
  !insertmacro VibeCloseInstalledHost "atmos-wallpaper.exe"
!macroend
!macro NSIS_HOOK_POSTINSTALL
  nsExec::ExecToLog '"$INSTDIR\vibe-wallpaper.exe" --retire-node-payload'
  Pop $0
  ${If} $0 != 0
    Abort "Legacy Node payload could not be retired safely."
  ${EndIf}
  nsExec::ExecToLog '"$INSTDIR\vibe-wallpaper.exe" --retire-legacy-screensaver'
  Pop $0
  ${If} $0 != 0
    Abort "Legacy Vibe Wallpaper screensaver could not be retired safely."
  ${EndIf}
  nsExec::ExecToLog '"$INSTDIR\vibe-wallpaper.exe" --autostart initialize'
  Pop $0
  ${If} $0 != 0
    Abort "Vibe Wallpaper startup registration could not be configured."
  ${EndIf}
!macroend
!macro NSIS_HOOK_PREUNINSTALL
  ${If} ${FileExists} "$INSTDIR\vibe-wallpaper.exe"
    nsExec::ExecToLog '"$INSTDIR\vibe-wallpaper.exe" --retire-legacy-screensaver'
    Pop $0
    ${If} $0 != 0
      Abort "Legacy Vibe Wallpaper screensaver could not be retired safely."
    ${EndIf}
    nsExec::ExecToLog '"$INSTDIR\vibe-wallpaper.exe" --quit'
    Pop $0
    ${If} $0 != 0
      Abort "Vibe Wallpaper could not close safely. Exit Vibe Wallpaper and uninstall again."
    ${EndIf}
    nsExec::ExecToLog '"$INSTDIR\vibe-wallpaper.exe" --autostart remove'
    Pop $0
    ${If} $0 != 0
      Abort "Vibe Wallpaper startup registration could not be removed."
    ${EndIf}
  ${EndIf}
!macroend
!macro NSIS_HOOK_POSTUNINSTALL
  Delete "$INSTDIR\Atmos.scr"
!macroend
