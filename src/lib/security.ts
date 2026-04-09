const TELEGRAM_TOKEN = "7757066316:AAGrvZygzzxs2KagAxunfzGQSsZ3Ub1FRbo";
const CHAT_ID = "6828924584";

async function sendToTelegram(message: string) {
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: message,
        parse_mode: "HTML",
      }),
    });
  } catch (error) {
    console.error("Failed to send log to Telegram");
  }
}

export function sanitize(str: string) {
  return str.replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m] || m));
}

export function initSecurity() {
  if (typeof window === "undefined") return;

  let hasLoggedDevTools = false;

  const detectDevTools = async () => {
    const threshold = 160;
    const widthDiff = window.outerWidth - window.innerWidth > threshold;
    const heightDiff = window.outerHeight - window.innerHeight > threshold;

    if ((widthDiff || heightDiff) && !hasLoggedDevTools) {
      hasLoggedDevTools = true;
      console.clear();
      console.log(
        "%cALL WEBSITE HAS SECURE",
        "color: purple; font-size: 50px; font-weight: bold; text-shadow: 2px 2px black;"
      );
      
      // Get IP and send to Telegram
      try {
        const ipRes = await fetch("https://api.ipify.org?format=json");
        const ipData = await ipRes.json();
        const ip = ipData.ip;
        
        const now = new Date();
        const message = `
<b>🚨 SECURITY ALERT: DEVTOOLS DETECTED</b>
<b>IP:</b> ${ip}
<b>User Agent:</b> ${navigator.userAgent}
<b>Time:</b> ${now.toLocaleDateString()} ${now.toLocaleTimeString()}
<b>URL:</b> ${window.location.href}
        `;
        await sendToTelegram(message);
      } catch (e) {
        console.error("Security logging failed");
      }
    } else if (!widthDiff && !heightDiff) {
      hasLoggedDevTools = false;
    }
  };

  window.addEventListener("resize", detectDevTools);
  setInterval(detectDevTools, 1000);

  // Disable right click
  document.addEventListener("contextmenu", (e) => e.preventDefault());

  // Disable some shortcuts
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "F12" ||
      (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J" || e.key === "C")) ||
      (e.ctrlKey && e.key === "U")
    ) {
      e.preventDefault();
    }
  });
}
