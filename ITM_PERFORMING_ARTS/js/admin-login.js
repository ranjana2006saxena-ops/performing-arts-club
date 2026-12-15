
document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("admin-login-form");
    const message = document.getElementById("login-message");
    const loginButton = document.getElementById("login-btn");

    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const email = document.getElementById("admin-email").value.trim();
        const password = document.getElementById("admin-password").value;

        message.textContent = "Checking login...";
        loginButton.disabled = true;

        try {
            // Step 1: Authenticate with Supabase
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            // Step 2: Check Super Admin permission
            const { data: admin, error: adminError } = await supabaseClient
                .from("admins")
                .select("role")
                .eq("user_id", data.user.id)
                .eq("role", "super_admin")
                .maybeSingle();

            if (adminError) throw adminError;

            if (!admin) {
                await supabaseClient.auth.signOut();
                throw new Error("You are not authorized as Super Admin.");
            }

            // Step 3: Redirect to dashboard
            message.textContent = "Login successful! Redirecting...";

            window.location.href = "admin-dashboard.html";

        } catch (error) {
            message.textContent = error.message;
            message.style.color = "#ff7777";
            loginButton.disabled = false;
        }

    });

});
