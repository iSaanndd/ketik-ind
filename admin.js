
const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginButton = document.getElementById("loginButton");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Memeriksa...";
    message.textContent = "";

    try {
        // Memeriksa email dan password
        const { data, error } =
            await window.supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {
            throw error;
        }

        // Memeriksa apakah akun terdaftar sebagai admin
        const { data: admin, error: adminError } =
            await window.supabaseClient
                .from("admins")
                .select("user_id")
                .eq("user_id", data.user.id)
                .maybeSingle();

        if (adminError) {
            throw adminError;
        }

        if (!admin) {
            await window.supabaseClient.auth.signOut();
            throw new Error("Akun ini tidak memiliki akses Admin.");
        }

        message.style.color = "green";
        message.textContent = "Login berhasil! Akun Admin terverifikasi.";

        loginButton.textContent = "Berhasil";

setTimeout(() => {
    window.location.href = "dashboard.html";
}, 1000);

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message;

        loginButton.disabled = false;
        loginButton.textContent = "Login Admin";
    }
});
