
document.addEventListener("DOMContentLoaded", () => {

    const sessionButtons = document.querySelectorAll("[data-photo-session]");
    const monthsContainer = document.getElementById("music-months-container");
    const photosContainer = document.getElementById("music-month-photos");

    const months = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    sessionButtons.forEach(button => {

        button.addEventListener("click", () => {

            const selectedSession = button.dataset.photoSession;

           
monthsContainer.innerHTML = `
    <div class="music-month-heading">
        <span>THE SOUNDTRACK OF OUR YEAR</span>
        <h3>${selectedSession} <em>— Select a Month</em></h3>
    </div>

    <div class="music-month-grid">
        ${months.map((month, index) => `
            <button type="button"
                    class="music-month-card"
                    data-month="${index + 1}">

                <span class="music-month-number">
                    ${(index + 1).toString().padStart(2, "0")}
                </span>

                <span class="music-month-note">♫</span>
                <span class="music-month-name">${month}</span>
                <span class="music-month-arrow">↗</span>

            </button>
        `).join("")}
    </div>
`;

            photosContainer.innerHTML = "";

            monthsContainer.querySelectorAll("[data-month]").forEach(monthButton => {

                monthButton.addEventListener("click", () => {
                    loadMusicPhotos(
                        selectedSession,
                        Number(monthButton.dataset.month),
                        months[Number(monthButton.dataset.month) - 1]
                    );
                });

            });

        });

    });

    async function loadMusicPhotos(session, monthNumber, monthName) {

        photosContainer.textContent = "Loading photographs...";

        const { data, error } = await supabaseClient
            .from("gallery")
            .select("*")
            .eq("division", "music")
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
                        <img src="${photo.image_url}"
                             alt="${photo.title || "Music photograph"}">
                        <h4>${photo.title || ""}</h4>
                        <p>${photo.description || ""}</p>
                    </div>
                `).join("")}
            </div>
        `;
    }

});
