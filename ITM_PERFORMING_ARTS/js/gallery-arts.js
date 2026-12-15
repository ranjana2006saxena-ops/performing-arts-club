
document.addEventListener("DOMContentLoaded", async () => {

    const galleryContainers = {
        Dance: document.getElementById("dance-gallery"),
        Music: document.getElementById("music-gallery"),
        Theatre: document.getElementById("theatre-gallery"),
        Celebration: document.getElementById("celebration-gallery")
    };

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    async function loadGallery() {

        Object.values(galleryContainers).forEach(container => {
            if (container) {
                container.innerHTML = "<p>Loading gallery...</p>";
            }
        });

        const { data, error } = await supabaseClient
            .from("gallery_images")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Gallery loading error:", error);

            Object.values(galleryContainers).forEach(container => {
                if (container) {
                    container.innerHTML =
                        "<p>Unable to load gallery images.</p>";
                }
            });

            return;
        }

        Object.entries(galleryContainers).forEach(([category, container]) => {

            if (!container) return;

            const images = data.filter(
                image => image.category === category
            );

            if (images.length === 0) {
                container.innerHTML =
                    "<p>No images added yet.</p>";
                return;
            }

            container.innerHTML = images.map(image => `
                <div class="gallery-item">

                    <img
                        src="${escapeHTML(image.image_url)}"
                        alt="${escapeHTML(image.title)}"
                        loading="lazy"
                    >

                    <div class="gallery-caption">
                        ${escapeHTML(image.title)}
                    </div>

                </div>
            `).join("");

        });
    }

    await loadGallery();

});
