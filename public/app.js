const form = document.getElementById("loginForm");
const msg = document.getElementById("msg");
const btn = document.getElementById("loginBtn");

const togglePwd = document.getElementById("togglePwd");
const passwordInput = document.getElementById("password");

togglePwd.addEventListener("click", () => {
  const isPwd = passwordInput.type === "password";
  passwordInput.type = isPwd ? "text" : "password";
  togglePwd.textContent = isPwd ? "🙈" : "👁️";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  msg.className = "msg";
  msg.textContent = "";
  btn.disabled = true;
  btn.textContent = "Logging in...";

  const email = document.getElementById("email").value.trim();
  const password = passwordInput.value;

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (res.ok && data.ok) {
      // نخزن الاسم (الايميل حالياً)
      localStorage.setItem("chat_name", email);

      // تحويل تلقائي لصفحة الشات
      window.location.href = "/chat.html";
      return;
    } else {
      msg.classList.add("err");
      msg.textContent = data.message || "حدث خطأ";
    }

  } catch (err) {
    msg.classList.add("err");
    msg.textContent = "تعذر الاتصال بالسيرفر";
  } finally {
    btn.disabled = false;
    btn.textContent = "Login";
  }
});