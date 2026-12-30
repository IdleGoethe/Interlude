using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Interlude
{
    internal sealed partial class Banner
    {
        private const string CardEntry = "https://" + Desktop.Host + "/reminders/card.html";
        private readonly Stopwatch cardClock = new Stopwatch();
        private readonly JavaScriptSerializer cardJson = new JavaScriptSerializer();
        private WebView2 cardView;
        private Task<bool> cardReady;
        private int generation, lifetimeMs;
        private bool preparingCard;
        internal string DisplayedStyle { get; private set; }

        protected override CreateParams CreateParams
        {
            get
            {
                var parameters = base.CreateParams;
                // Confirming a preview must not deactivate the settings form and discard its draft.
                parameters.ExStyle |= 0x08000000; // WS_EX_NOACTIVATE
                return parameters;
            }
        }

        private sealed class CardSize
        {
            public int width { get; set; }
            public int height { get; set; }
            public int radius { get; set; }
            public string style { get; set; }
        }

        private void CancelCard()
        {
            generation++;
            preparingCard = false;
            DisplayedStyle = null;
            if (cardView != null) cardView.Visible = false;
        }

        // Hiding a window that hasn't finished loading must also cancel its pending show.
        internal void Dismiss()
        {
            CancelCard();
            Hide();
        }

        private async Task<bool> LoadCard(CoreWebView2Environment environment)
        {
            var view = new WebView2 { Dock = DockStyle.Fill, TabStop = false, DefaultBackgroundColor = Color.Transparent };
            cardView = view;
            Controls.Add(view);
            await view.EnsureCoreWebView2Async(environment);
            if (IsDisposed || view != cardView) return false;
            var core = view.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsZoomControlEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.SetVirtualHostNameToFolderMapping(Desktop.Host, Path.Combine(Application.StartupPath, "web"), CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting += (sender, args) => args.Cancel = args.Uri != CardEntry;
            core.NewWindowRequested += (sender, args) => args.Handled = true;
            core.PermissionRequested += (sender, args) => args.State = CoreWebView2PermissionState.Deny;
            core.DownloadStarting += (sender, args) => args.Cancel = true;
            core.WebMessageReceived += (sender, args) => {
                if (!IsDisposed && view == cardView && args.Source == CardEntry && DisplayedStyle != null &&
                    int.TryParse(args.WebMessageAsJson, out int token) && token == generation) Dismiss();
            };
            var loaded = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            core.NavigationCompleted += (sender, args) => loaded.TrySetResult(args.IsSuccess);
            core.ProcessFailed += (sender, args) => {
                loaded.TrySetResult(false);
                if (view != cardView || IsDisposed) return;
                if (DisplayedStyle != null) Dismiss();
                cardReady = null;
            };
            core.Navigate(CardEntry);
            return await loaded.Task;
        }

        private async Task<CardSize> RenderCard(CoreWebView2Environment environment, int token, string payload)
        {
            if (cardReady == null)
            {
                cardView?.Dispose();
                cardReady = LoadCard(environment);
            }
            if (!await cardReady || IsDisposed || token != generation) return null;
            string value = await cardView.CoreWebView2.ExecuteScriptAsync("showCard(" + payload + ")");
            return cardJson.Deserialize<CardSize>(value);
        }

        internal async void PresentReminder(string text, int minutes, string icon, bool preview, string style,
                                            CoreWebView2Environment environment)
        {
            int lifetime = preview ? 4000 : 12000;
            string subtitle = (preview ? "预览 · " : "") + "每 " + minutes + " 分钟";
            if (!string.IsNullOrEmpty(style) && style != "glass")
            {
                Dismiss();
                int token = generation;
                reminder = preparingCard = true;
                var area = Screen.FromPoint(Cursor.Position).WorkingArea;
                Location = new Point(area.Right - 368, area.Top + 16);
                float scale = Desktop.ScaleAt(Handle);
                try
                {
                    string payload = cardJson.Serialize(new { text, minutes, icon, preview, style, token, windows = true, dark = !LightTheme() });
                    var pending = RenderCard(environment, token, payload);
                    var result = await Task.WhenAny(pending, Task.Delay(2500));
                    if (IsDisposed || token != generation) return;
                    var box = result == pending ? await pending : null;
                    if (box != null && box.style == style && box.width >= 200 && box.width <= 420 && box.height >= 40 && box.height <= 250)
                    {
                        preparingCard = false;
                        DisplayedStyle = style;
                        Size = new Size((int)Math.Ceiling(box.width * scale), (int)Math.Ceiling(box.height * scale));
                        Location = new Point(area.Right - Width - (int)(20 * scale), area.Top + (int)(16 * scale));
                        Round(Math.Max(1, Math.Min(Height / 2, (int)(box.radius * scale))));
                        action.Visible = false;
                        cardView.Visible = true;
                        cardView.BringToFront();
                        lifetimeMs = lifetime;
                        cardClock.Restart();
                        Show();
                        return;
                    }
                    cardReady = null;
                }
                catch (Exception ex) when (ex is InvalidOperationException || ex is COMException || ex is OperationCanceledException || ex is ArgumentException)
                {
                    if (IsDisposed || token != generation) return;
                    cardReady = null;
                }
            }
            // Missing page, older runtime, or a renderer failure: keep the native reminder usable.
            Present(text, subtitle, "知道了", lifetime, null, icon);
        }

        internal void Expire()
        {
            if (!Visible || !reminder || preparingCard) return;
            if (cardClock.ElapsedMilliseconds >= lifetimeMs) { Dismiss(); return; }
            bool hover = Bounds.Contains(Cursor.Position);
            bool changed = hover == cardClock.IsRunning;
            if (hover) cardClock.Stop(); else cardClock.Start();
            if ((!hover || changed) && (DisplayedStyle == "spring" || DisplayedStyle == "plain" || DisplayedStyle == "orbit"))
                UpdateProgress(generation, 1 - cardClock.Elapsed.TotalMilliseconds / lifetimeMs, hover);
        }

        private async void UpdateProgress(int token, double fraction, bool paused)
        {
            try
            {
                await cardView.CoreWebView2.ExecuteScriptAsync(FormattableString.Invariant($"cardProgress({token},{fraction},{(paused ? "true" : "false")})"));
            }
            catch (Exception ex) when (ex is InvalidOperationException || ex is COMException || ex is OperationCanceledException)
            {
                if (!IsDisposed && token == generation) Dismiss();
            }
        }
    }
}
