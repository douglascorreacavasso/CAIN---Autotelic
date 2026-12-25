"""Window-only bridge, model and app state remain unchanged."""
import sys
import ctypes
class Chrome:
    def __init__(self):self._window=None
    def minimize(self):self._window.minimize();return True
    def toggle(self):
        from System.Windows.Forms import FormWindowState
        if self._window.native.WindowState==FormWindowState.Maximized:self._window.restore()
        else:self._window.maximize()
        return True
    def close(self):self._window.destroy();return True
    def drag(self):
        from System import Action
        from ctypes import wintypes
        n=self._window.native
        def move():
            u=ctypes.WinDLL('user32');u.SendMessageW.argtypes=[wintypes.HWND,wintypes.UINT,wintypes.WPARAM,wintypes.LPARAM]
            u.ReleaseCapture();u.SendMessageW(int(n.Handle.ToInt64()),0xA1,2,0)
        n.BeginInvoke(Action(move));return True
    def resize(self,w,h):
        from System.Windows.Forms import FormWindowState
        if self._window.native.WindowState!=FormWindowState.Normal:return False
        self._window.resize(max(850,min(4096,int(w))),max(600,min(2160,int(h))));return True
    def attach(self,window):
        self._window=window
        if sys.platform!='win32':return
        def rounding(sender=None,args=None):
            from System.Drawing import Region
            from System.Drawing.Drawing2D import GraphicsPath
            from System.Windows.Forms import FormWindowState
            n=window.native;old=n.Region
            if n.WindowState==FormWindowState.Maximized:n.Region=None
            elif n.Width>30 and n.Height>30:
                w,h=int(n.Width),int(n.Height);r=14;g=GraphicsPath()
                g.AddArc(0,0,2*r,2*r,180,90);g.AddLine(r,0,w-r,0)
                g.AddArc(w-2*r,0,2*r,2*r,270,90);g.AddLine(w,r,w,h-r)
                g.AddArc(w-2*r,h-2*r,2*r,2*r,0,90);g.AddLine(w-r,h,r,h)
                g.AddArc(0,h-2*r,2*r,2*r,90,90);g.AddLine(0,h-r,0,r);g.CloseFigure()
                n.Region=Region(g);g.Dispose()
            if old is not None:old.Dispose()
        def before():
            n=window.native;n.Resize+=rounding;rounding()
        window.events.before_show+=before
