document.addEventListener("DOMContentLoaded", () => {

    const sessionButtons = document.querySelectorAll("[data-photo-session]");
    const monthsContainer = document.getElementById("dance-months-container");
    const photosContainer = document.getElementById("dance-month-photos");

    const months = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    sessionButtons.forEach(button => {

        button.addEventListener("click", () => {

            const selectedSession = button.dataset.photoSession;

            monthsContainer.innerHTML = `
                <h3 class="section-heading" style="margin-top:35px;">
                    ${selectedSession} — Select a Month
                </h3>

                <div class="session-grid">
                    ${months.map((month, index) => `
                        <button type="button"
                                class="session-card month-card"
                                data-month="${index + 1}">
                            <h3>${month}</h3>
                        </button>
                    `).join("")}
                </div>
            `;

            photosContainer.innerHTML = "";

            monthsContainer.querySelectorAll("[data-month]").forEach(monthButton => {

                monthButton.addEventListener("click", () => {
                    loadDancePhotos(
                        selectedSession,
                        Number(monthButton.dataset.month),
                        months[Number(monthButton.dataset.month) - 1]
                    );
                });

            });

        });

    });

    async function loadDancePhotos(session, monthNumber, monthName) {

        photosContainer.innerHTML = "<p>Loading photographs...</p>";

        const { data, error } = await supabaseClient
            .from("gallery")
            .select("*")
            .eq("division", "dance")
            .eq("session", session)
            .eq("month", monthNumber)
            .eq("status", "published")
            .order("created_at", { ascending: false });

        if (error) {
            photosContainer.textContent = "Unable to load photographs.";
            console.error(error);
            return;
        }

        if (!data || data.length === 0) {
            photosContainer.textContent =
                `No published photographs available for ${monthName} ${session}.`;
            return;
        }

        photosContainer.innerHTML = `
            <h3>${monthName} ${session}</h3>
            <div class="gallery-grid">
                ${data.map(photo => `
                    <div class="gallery-item">
                        <img src="${photo.image_url}" alt="${photo.title || "Dance photograph"}">
                        <h4>${photo.title || ""}</h4>
                        <p>${photo.description || ""}</p>
                    </div>
                `).join("")}
            </div>
        `;
    }

});