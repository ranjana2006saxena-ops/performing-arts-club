

document.addEventListener("DOMContentLoaded", async () => {

    // 1. Check Super Admin session
    const { data: { session }, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !session) {
        window.location.href = "admin-login.html";
        return;
    }

    // 2. Verify Super Admin role
    const { data: admin, error: adminError } = await supabaseClient
        .from("admins")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "super_admin")
        .maybeSingle();

    if (adminError || !admin) {
        await supabaseClient.auth.signOut();
        window.location.href = "admin-login.html";
        return;
    }

    // 3. Logout
    document.getElementById("logout-btn").addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "admin-login.html";
    });

    const divisionSelect = document.getElementById("division-select");
    const contentArea = document.getElementById("dashboard-content");

    // 4. Load dashboard statistics
    async function loadStats() {
        const division = divisionSelect.value;

        const tables = [
            { table: "events", element: "total-events" },
            { table: "gallery", element: "total-gallery" },
            { table: "activities", element: "total-activities" },
            { table: "announcements", element: "total-announcements" }
        ];

        for (const item of tables) {
            document.getElementById(item.element).textContent = "...";
        }

        const results = await Promise.all(
            tables.map(item =>
                supabaseClient
                    .from(item.table)
                    .select("*", { count: "exact", head: true })
                    .eq("division", division)
            )
        );

        results.forEach((result, index) => {
            const element = document.getElementById(tables[index].element);

            if (result.error) {
                element.textContent = "Error";
                console.error(result.error);
            } else {
                element.textContent = result.count ?? 0;
            }
        });
    }

    await loadStats();

    divisionSelect.addEventListener("change", async () => {
        await loadStats();

        if (document.querySelector('[data-section].active')?.dataset.section === "events") {
            await showEvents();
        }
    });

    // 5. Safe text display
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // 6. Events manager
    
async function showEvents() {

    const division = divisionSelect.value;

    contentArea.innerHTML = `
        <h2>Manage Events</h2>

        <p>Manage events for the selected division.</p>

        <form id="event-form" style="margin-top:20px;">

            <h3 id="event-form-heading">Add New Event</h3>

            <input type="hidden" id="event-id">

            <label>Event Title</label>
            <input type="text" id="event-title" required
                placeholder="Enter event title">

            <label>Description</label>
            <textarea id="event-description" required
                placeholder="Enter event description"></textarea>

            <label>Event Date</label>
            <input type="date" id="event-date" required>

            <label>Venue</label>
            <input type="text" id="event-venue"
                placeholder="Enter event venue">

            <label>Image URL</label>
            <input type="url" id="event-image"
                placeholder="Paste image URL">

            <label>Event Session</label>
            <select id="event-session" required>
                <option value="">Select Session</option>
                <option value="2023-24">2023–24</option>
                <option value="2024-25">2024–25</option>
                <option value="2025-26">2025–26</option>
                <option value="2026-27">2026–27</option>
            </select>

            <label>Status</label>
            <select id="event-status">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
            </select>

            <button type="submit" id="save-event-btn">
                Save Event
            </button>

            <button type="button" id="cancel-edit-btn" hidden>
                Cancel Edit
            </button>

            <p id="event-message"></p>

        </form>

        <hr style="margin:25px 0;">

        <h3>Existing Events</h3>

        <div id="events-list">Loading events...</div>
    `;

    const eventForm = document.getElementById("event-form");
    const eventsList = document.getElementById("events-list");
    const message = document.getElementById("event-message");
    const cancelButton = document.getElementById("cancel-edit-btn");

    let editingEventId = null;

    // Fetch events
    async function fetchEvents() {

        const { data, error } = await supabaseClient
            .from("events")
            .select("*")
            .eq("division", division)
            .order("event_date", { ascending: false });

        if (error) {
            eventsList.textContent = "Error loading events: " + error.message;
            console.error(error);
            return;
        }

        if (!data || data.length === 0) {
            eventsList.innerHTML = "<p>No events added yet.</p>";
            return;
        }

        eventsList.innerHTML = data.map(event => `
            <div style="padding:18px; margin:15px 0;
                border:1px solid #777; border-radius:10px;">

                <h3>${escapeHTML(event.title)}</h3>

                <p>${escapeHTML(event.description)}</p>

                <p>Date: ${escapeHTML(event.event_date)}</p>

                <p>Venue: ${escapeHTML(event.venue)}</p>

                <p>Session: ${escapeHTML(event.session || "Not assigned")}</p>

                <p>Status: ${escapeHTML(event.status)}</p>

                <button type="button" data-edit="${event.id}">
                    Edit
                </button>

                <button type="button" data-delete="${event.id}">
                    Delete
                </button>

            </div>
        `).join("");

        // Edit event
        eventsList.querySelectorAll("[data-edit]").forEach(button => {

            button.addEventListener("click", () => {

                const event = data.find(
                    item => item.id === button.dataset.edit
                );

                if (!event) return;

                editingEventId = event.id;

                document.getElementById("event-title").value = event.title || "";
                document.getElementById("event-description").value = event.description || "";
                document.getElementById("event-date").value = event.event_date || "";
                document.getElementById("event-venue").value = event.venue || "";
                document.getElementById("event-image").value = event.image_url || "";
                document.getElementById("event-session").value = event.session || "";
                document.getElementById("event-status").value = event.status || "draft";

                document.getElementById("event-form-heading").textContent = "Edit Event";
                document.getElementById("save-event-btn").textContent = "Update Event";

                cancelButton.hidden = false;

                eventForm.scrollIntoView({ behavior: "smooth" });

            });

        });

        // Delete event
        eventsList.querySelectorAll("[data-delete]").forEach(button => {

            button.addEventListener("click", async () => {

                if (!confirm("Are you sure you want to delete this event?")) {
                    return;
                }

                const { error } = await supabaseClient
                    .from("events")
                    .delete()
                    .eq("id", button.dataset.delete)
                    .eq("division", division);

                if (error) {
                    alert("Delete failed: " + error.message);
                    return;
                }

                await fetchEvents();
                await loadStats();

            });

        });

    }

    // Save or update event
    eventForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const eventData = {
            title: document.getElementById("event-title").value.trim(),
            description: document.getElementById("event-description").value.trim(),
            event_date: document.getElementById("event-date").value,
            venue: document.getElementById("event-venue").value.trim(),
            image_url: document.getElementById("event-image").value.trim() || null,
            session: document.getElementById("event-session").value,
            status: document.getElementById("event-status").value,
            division: division
        };

        const saveButton = document.getElementById("save-event-btn");

        saveButton.disabled = true;
        message.textContent = "Saving event...";

        let result;

        if (editingEventId) {

            result = await supabaseClient
                .from("events")
                .update(eventData)
                .eq("id", editingEventId)
                .eq("division", division);

        } else {

            result = await supabaseClient
                .from("events")
                .insert([eventData]);

        }

        saveButton.disabled = false;

        if (result.error) {
            message.textContent = "Error: " + result.error.message;
            return;
        }

        message.textContent = editingEventId
            ? "Event updated successfully!"
            : "Event added successfully!";

        editingEventId = null;
        eventForm.reset();

        document.getElementById("event-form-heading").textContent = "Add New Event";
        saveButton.textContent = "Save Event";

        cancelButton.hidden = true;

        await fetchEvents();
        await loadStats();

    });

    // Cancel editing
    cancelButton.addEventListener("click", () => {

        editingEventId = null;
        eventForm.reset();

        document.getElementById("event-form-heading").textContent = "Add New Event";
        document.getElementById("save-event-btn").textContent = "Save Event";

        cancelButton.hidden = true;
        message.textContent = "";

    });

    await fetchEvents();

}

// 7. Gallery Management

async function showGallery() {

    const division = divisionSelect.value;

    const sessions = division === "arts"
        ? ["2023-24", "2024-25", "2025-26", "2026-27"]
        : ["2025-26", "2026-27"];

    const months = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    const sessionOptions = sessions.map(session =>
        `<option value="${session}">${session.replace("-", "–")}</option>`
    ).join("");

    const monthOptions = months.map((month, index) =>
        `<option value="${index + 1}">${month}</option>`
    ).join("");

    contentArea.innerHTML = `
        <div class="gallery-page">

            <div class="gallery-header">
                <div>
                    <h2>Gallery Management</h2>
                    <p>Organize and manage photos across Arts, Dance and Music.</p>
                </div>

                <span class="gallery-division">
                    ${escapeHTML(division.toUpperCase())} DIVISION
                </span>
            </div>

            <div class="gallery-upload-card">

                <div class="gallery-section-heading">
                    <h3 id="gallery-form-heading">Upload New Image</h3>
                    <p>Add photographs to a particular session and month.</p>
                </div>

                <form id="gallery-form">

                    <div class="gallery-form-grid">

                        <div class="gallery-field">
                            <label>Image Title</label>
                            <input type="text" id="gallery-title"
                                placeholder="Enter image title" required>
                        </div>

                        <div class="gallery-field">
                            <label>Image Status</label>
                            <select id="gallery-status">
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                            </select>
                        </div>

                        <div class="gallery-field">
                            <label>Session</label>
                            <select id="gallery-session" required>
                                <option value="">Select Session</option>
                                ${sessionOptions}
                            </select>
                        </div>

                        <div class="gallery-field">
                            <label>Month</label>
                            <select id="gallery-month" required>
                                <option value="">Select Month</option>
                                ${monthOptions}
                            </select>
                        </div>

                        <div class="gallery-field">
                            <label>Event Date</label>
                            <input type="date" id="gallery-date">
                        </div>

                        <div class="gallery-field">
                            <label>Event Time</label>
                            <input type="time" id="gallery-time">
                        </div>

                        <div class="gallery-field gallery-full">
                            <label>Venue</label>
                            <input type="text" id="gallery-venue"
                                placeholder="Enter event venue">
                        </div>

                        <div class="gallery-field gallery-full">
                            <label>Description</label>
                            <textarea id="gallery-description"
                                placeholder="Write a short description..."></textarea>
                        </div>

                        <div class="gallery-field gallery-full">
                            <label>Select Image</label>
                            <input type="file" id="gallery-file"
                                accept="image/*">
                            <small>Choose an image. During editing, leave empty to keep the existing image.</small>
                        </div>

                    </div>

                    <div class="gallery-form-footer">
                        <p id="gallery-message"></p>

                        <button type="submit" id="gallery-save-btn">
                            Upload Image
                        </button>

                        <button type="button" id="gallery-cancel-btn" hidden>
                            Cancel Edit
                        </button>
                    </div>

                </form>
            </div>

            <div class="gallery-collection">

                <div class="gallery-section-heading">
                    <h3>Gallery Collection</h3>
                    <p>View and manage all uploaded images.</p>
                </div>

                <div id="gallery-list" class="gallery-grid">
                    <p>Loading images...</p>
                </div>

            </div>

        </div>
    `;

    const galleryForm = document.getElementById("gallery-form");
    const galleryList = document.getElementById("gallery-list");
    const galleryMessage = document.getElementById("gallery-message");
    const saveButton = document.getElementById("gallery-save-btn");
    const cancelButton = document.getElementById("gallery-cancel-btn");

    let editingGalleryId = null;
    let editingGalleryImageUrl = null;

    function resetGalleryForm() {

        galleryForm.reset();

        editingGalleryId = null;
        editingGalleryImageUrl = null;

        document.getElementById("gallery-form-heading").textContent =
            "Upload New Image";

        saveButton.textContent = "Upload Image";
        cancelButton.hidden = true;

        galleryMessage.textContent = "";
    }

    async function fetchGallery() {

        galleryList.innerHTML = "<p>Loading images...</p>";

        const { data, error } = await supabaseClient
            .from("gallery")
            .select("*")
            .eq("division", division)
            .order("created_at", { ascending: false });

        if (error) {
            galleryList.textContent =
                "Error loading gallery: " + error.message;
            return;
        }

        if (!data || data.length === 0) {
            galleryList.innerHTML = "<p>No gallery images added yet.</p>";
            return;
        }

        galleryList.innerHTML = data.map(item => `
            <div style="padding:18px; margin:15px 0;
                border:1px solid #704568; border-radius:12px;">

                <img src="${escapeHTML(item.image_url)}"
                    alt="${escapeHTML(item.title)}"
                    style="width:100%; max-width:250px;
                    height:170px; object-fit:cover; border-radius:8px;">

                <h3>${escapeHTML(item.title)}</h3>

                <p>${escapeHTML(item.description || "")}</p>

                <p><strong>Session:</strong>
                    ${escapeHTML(item.session || "Not assigned")}</p>

                <p><strong>Month:</strong>
                    ${escapeHTML(
                        item.month
                            ? months[Number(item.month) - 1] || "Not assigned"
                            : "Not assigned"
                    )}</p>

                <p><strong>Date:</strong>
                    ${escapeHTML(item.event_date || "Not specified")}</p>

                <p><strong>Time:</strong>
                    ${escapeHTML(item.event_time || "Not specified")}</p>

                <p><strong>Venue:</strong>
                    ${escapeHTML(item.venue || "Not specified")}</p>

                <p><strong>Status:</strong>
                    ${escapeHTML(item.status)}</p>

                <button type="button" data-gallery-edit="${item.id}">
                    Edit Image
                </button>

                <button type="button" data-gallery-delete="${item.id}">
                    Delete Image
                </button>

            </div>
        `).join("");

        // EDIT IMAGE
        galleryList.querySelectorAll("[data-gallery-edit]").forEach(button => {

            button.addEventListener("click", () => {

                const item = data.find(image =>
                    String(image.id) === button.dataset.galleryEdit
                );

                if (!item) return;

                editingGalleryId = item.id;
                editingGalleryImageUrl = item.image_url;

                document.getElementById("gallery-title").value =
                    item.title || "";

                document.getElementById("gallery-description").value =
                    item.description || "";

                document.getElementById("gallery-session").value =
                    item.session || "";

                document.getElementById("gallery-month").value =
                    item.month || "";

                document.getElementById("gallery-date").value =
                    item.event_date || "";

                document.getElementById("gallery-time").value =
                    item.event_time ? item.event_time.substring(0, 5) : "";

                document.getElementById("gallery-venue").value =
                    item.venue || "";

                document.getElementById("gallery-status").value =
                    item.status || "draft";

                document.getElementById("gallery-form-heading").textContent =
                    "Edit Gallery Image";

                saveButton.textContent = "Update Image";
                cancelButton.hidden = false;

                galleryMessage.textContent =
                    "Editing: " + item.title;

                galleryForm.scrollIntoView({ behavior: "smooth" });

            });

        });

        // DELETE IMAGE
        galleryList.querySelectorAll("[data-gallery-delete]").forEach(button => {

            button.addEventListener("click", async () => {

                if (!confirm("Are you sure you want to delete this image?")) {
                    return;
                }

                const item = data.find(image =>
                    String(image.id) === button.dataset.galleryDelete
                );

                if (!item) return;

                const imagePath = decodeURIComponent(
                    item.image_url.split("/arts-gallery/")[1] || ""
                );

                if (imagePath) {

                    const { error: storageError } = await supabaseClient
                        .storage
                        .from("arts-gallery")
                        .remove([imagePath]);

                    if (storageError) {
                        alert("Storage deletion failed: " + storageError.message);
                        return;
                    }
                }

                const { error: deleteError } = await supabaseClient
                    .from("gallery")
                    .delete()
                    .eq("id", item.id)
                    .eq("division", division);

                if (deleteError) {
                    alert("Database deletion failed: " + deleteError.message);
                    return;
                }

                await fetchGallery();
                await loadStats();

            });

        });

    }

    // CANCEL EDIT
    cancelButton.addEventListener("click", resetGalleryForm);

    // UPLOAD OR UPDATE IMAGE
    galleryForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const file = document.getElementById("gallery-file").files[0];

        if (!editingGalleryId && !file) {
            galleryMessage.textContent = "Please select an image.";
            return;
        }

        if (file && !file.type.startsWith("image/")) {
            galleryMessage.textContent = "Please select a valid image.";
            return;
        }

        saveButton.disabled = true;
        galleryMessage.textContent = "Saving image...";

        let uploadedFilePath = null;

        try {

            let imageUrl = editingGalleryImageUrl;

            // Upload replacement image if selected
            if (file) {

                const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

                uploadedFilePath =
                    `${division}/${Date.now()}-${safeName}`;

                const { error: uploadError } = await supabaseClient
                    .storage
                    .from("arts-gallery")
                    .upload(uploadedFilePath, file);

                if (uploadError) throw uploadError;

                const { data: publicData } = supabaseClient
                    .storage
                    .from("arts-gallery")
                    .getPublicUrl(uploadedFilePath);

                imageUrl = publicData.publicUrl;
            }

            const galleryData = {
                title: document.getElementById("gallery-title").value.trim(),
                description: document.getElementById("gallery-description").value.trim(),
                session: document.getElementById("gallery-session").value,
                month: Number(document.getElementById("gallery-month").value),
                event_date: document.getElementById("gallery-date").value || null,
                event_time: document.getElementById("gallery-time").value || null,
                venue: document.getElementById("gallery-venue").value.trim() || null,
                image_url: imageUrl,
                division: division,
                status: document.getElementById("gallery-status").value
            };

            let result;

            if (editingGalleryId) {

                result = await supabaseClient
                    .from("gallery")
                    .update(galleryData)
                    .eq("id", editingGalleryId)
                    .eq("division", division);

            } else {

                result = await supabaseClient
                    .from("gallery")
                    .insert([galleryData]);

            }

            if (result.error) throw result.error;

            // Remove old image after successful replacement
            if (editingGalleryId && file && editingGalleryImageUrl) {

                const oldPath = decodeURIComponent(
                    editingGalleryImageUrl.split("/arts-gallery/")[1] || ""
                );

                if (oldPath) {
                    await supabaseClient.storage
                        .from("arts-gallery")
                        .remove([oldPath]);
                }
            }

            const successMessage = editingGalleryId
                ? "Image updated successfully!"
                : "Image uploaded successfully!";

            resetGalleryForm();

            galleryMessage.textContent = successMessage;

            await fetchGallery();
            await loadStats();

            galleryMessage.textContent = successMessage;

        } catch (error) {

            // Remove newly uploaded file if database save failed
            if (uploadedFilePath) {
                await supabaseClient.storage
                    .from("arts-gallery")
                    .remove([uploadedFilePath]);
            }

            galleryMessage.textContent = "Error: " + error.message;

        } finally {

            saveButton.disabled = false;

        }

    });

    await fetchGallery();

}


// 6. Activities Management
async function showActivities() {

    let editingActivityId = null;

    contentArea.innerHTML = `
        <div class="gallery-page">
            <div class="gallery-header">
                <div>
                    <h2>Manage Activities</h2>
                    <p>Add and manage activities across Arts, Dance and Music.</p>
                </div>
            </div>

            <div class="gallery-upload-card">
                <h3 id="activity-form-heading">Add New Activity</h3>

                <form id="activity-form">

                    <div class="gallery-form-grid">

                        <div class="gallery-field">
                            <label>Activity Title</label>
                            <input type="text" id="activity-title"
                                placeholder="Enter activity title" required>
                        </div>

                        <div class="gallery-field">
                            <label>Activity Status</label>
                            <select id="activity-status">
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                            </select>
                        </div>

                        <div class="gallery-field">
                            <label>Activity Date</label>
                            <input type="date" id="activity-date">
                        </div>

                        <div class="gallery-field">
                            <label>Activity Time</label>
                            <input type="time" id="activity-time">
                        </div>

                        <div class="gallery-field gallery-full">
                            <label>Venue</label>
                            <input type="text" id="activity-venue"
                                placeholder="Enter activity venue">
                        </div>

                        <div class="gallery-field gallery-full">
                            <label>Description</label>
                            <textarea id="activity-description"
                                placeholder="Describe the activity"></textarea>
                        </div>

                        <div class="gallery-field gallery-full">
                            <label>Select Activity Image (Optional)</label>
                            <input type="file" id="activity-image" accept="image/*">
                        </div>

                    </div>

                    <div class="gallery-form-footer">
                        <button type="submit" id="activity-save-btn">
                            Add Activity
                        </button>

                        <button type="button" id="activity-cancel-btn"
                            style="display:none;">
                            Cancel Edit
                        </button>
                    </div>

                    <p id="activity-message"></p>

                </form>
            </div>

            <div class="gallery-header">
                <h3>Activities Collection</h3>
            </div>

            <div id="activities-list"></div>
        </div>
    `;

    const activityForm = document.getElementById("activity-form");
    const activityMessage = document.getElementById("activity-message");
    const activitiesList = document.getElementById("activities-list");
    const saveButton = document.getElementById("activity-save-btn");
    const cancelButton = document.getElementById("activity-cancel-btn");

    function resetActivityForm() {
        activityForm.reset();
        editingActivityId = null;

        document.getElementById("activity-form-heading").textContent =
            "Add New Activity";

        saveButton.textContent = "Add Activity";
        cancelButton.style.display = "none";
        activityMessage.textContent = "";
    }

    async function fetchActivities() {

        activitiesList.innerHTML = "<p>Loading activities...</p>";

        const { data, error } = await supabaseClient
            .from("activities")
            .select("*")
            .eq("division", divisionSelect.value)
            .order("created_at", { ascending: false });

        if (error) {
            activitiesList.innerHTML =
                "<p>Unable to load activities: " +
                escapeHTML(error.message) + "</p>";
            return;
        }

        if (!data || data.length === 0) {
            activitiesList.innerHTML =
                "<p>No activities added yet.</p>";
            return;
        }

        activitiesList.innerHTML = data.map(activity => `
            <div class="gallery-upload-card" style="margin-bottom:20px;">

                ${activity.image_url ? `
                    <img src="${escapeHTML(activity.image_url)}"
                        alt="${escapeHTML(activity.title)}"
                        style="width:180px;max-height:130px;object-fit:cover;border-radius:10px;">
                ` : ""}

                <h3>${escapeHTML(activity.title)}</h3>

                <p>${escapeHTML(activity.description || "")}</p>

                <p><strong>Date:</strong>
                    ${escapeHTML(activity.activity_date || "Not added")}
                </p>

                <p><strong>Time:</strong>
                    ${escapeHTML(activity.activity_time || "Not added")}
                </p>

                <p><strong>Venue:</strong>
                    ${escapeHTML(activity.venue || "Not added")}
                </p>

                <p><strong>Status:</strong>
                    ${escapeHTML(activity.status)}
                </p>

                <button type="button" data-edit="${activity.id}">
                    Edit Activity
                </button>

                <button type="button" data-delete="${activity.id}">
                    Delete Activity
                </button>

            </div>
        `).join("");

        activitiesList.querySelectorAll("[data-edit]").forEach(button => {

            button.addEventListener("click", () => {

                const activity = data.find(item =>
                    String(item.id) === button.dataset.edit
                );

                if (!activity) return;

                editingActivityId = activity.id;

                document.getElementById("activity-title").value =
                    activity.title || "";

                document.getElementById("activity-description").value =
                    activity.description || "";

                document.getElementById("activity-status").value =
                    activity.status || "draft";

                document.getElementById("activity-date").value =
                    activity.activity_date || "";

                document.getElementById("activity-time").value =
                    activity.activity_time || "";

                document.getElementById("activity-venue").value =
                    activity.venue || "";

                document.getElementById("activity-form-heading").textContent =
                    "Edit Activity";

                saveButton.textContent = "Update Activity";
                cancelButton.style.display = "inline-block";

                activityMessage.textContent = "";

                document.getElementById("activity-form-heading")
                    .scrollIntoView({ behavior: "smooth" });
            });
        });

        activitiesList.querySelectorAll("[data-delete]").forEach(button => {

            button.addEventListener("click", async () => {

                if (!confirm("Are you sure you want to delete this activity?")) {
                    return;
                }

                const { error } = await supabaseClient
                    .from("activities")
                    .delete()
                    .eq("id", button.dataset.delete);

                if (error) {
                    alert("Unable to delete activity: " + error.message);
                    return;
                }

                await fetchActivities();
                await loadStats();
            });
        });
    }

    cancelButton.addEventListener("click", resetActivityForm);

    activityForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const title = document.getElementById("activity-title").value.trim();
        const description =
            document.getElementById("activity-description").value.trim();

        const status = document.getElementById("activity-status").value;
        const activityDate = document.getElementById("activity-date").value;
        const activityTime = document.getElementById("activity-time").value;
        const venue = document.getElementById("activity-venue").value.trim();

        const file = document.getElementById("activity-image").files[0];

        if (!title) {
            activityMessage.textContent = "Please enter an activity title.";
            return;
        }

        if (file && !file.type.startsWith("image/")) {
            activityMessage.textContent = "Please select a valid image.";
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {

            let imageUrl = null;

            if (file) {

                const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
                const filePath = `activities/${Date.now()}_${safeFileName}`;

                const { error: uploadError } = await supabaseClient
                    .storage
                    .from("arts-gallery")
                    .upload(filePath, file);

                if (uploadError) throw uploadError;

                const { data: publicData } = supabaseClient
                    .storage
                    .from("arts-gallery")
                    .getPublicUrl(filePath);

                imageUrl = publicData.publicUrl;
            }

            const activityData = {
                title: title,
                description: description,
                status: status,
                activity_date: activityDate || null,
                activity_time: activityTime || null,
                venue: venue || null,
                division: divisionSelect.value
            };

            if (imageUrl) {
                activityData.image_url = imageUrl;
            }

            let result;

            if (editingActivityId) {

                result = await supabaseClient
                    .from("activities")
                    .update(activityData)
                    .eq("id", editingActivityId);

            } else {

                activityData.image_url = imageUrl;

                result = await supabaseClient
                    .from("activities")
                    .insert([activityData]);
            }

            if (result.error) throw result.error;

            resetActivityForm();

            activityMessage.textContent = editingActivityId
                ? "Activity updated successfully!"
                : "Activity saved successfully!";

            await fetchActivities();
            await loadStats();

        } catch (error) {

            activityMessage.textContent =
                "Error: " + error.message;

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = editingActivityId
                ? "Update Activity"
                : "Add Activity";
        }
    });

    await fetchActivities();
}

// 7. Announcements Management
async function showAnnouncements() {

    let editingAnnouncementId = null;

    contentArea.innerHTML = `
        <div class="gallery-page">

            <div class="gallery-header">
                <div>
                    <h2>Manage Announcements</h2>
                    <p>Create and manage announcements across Arts, Dance and Music.</p>
                </div>
            </div>

            <div class="gallery-upload-card">

                <h3 id="announcement-form-heading">Add New Announcement</h3>

                <form id="announcement-form">

                    <div class="gallery-form-grid">

                        <div class="gallery-field gallery-full">
                            <label>Announcement Title</label>
                            <input type="text" id="announcement-title"
                                placeholder="Enter announcement title" required>
                        </div>

                        <div class="gallery-field">
                            <label>Announcement Status</label>
                            <select id="announcement-status">
                                <option value="draft">Draft</option>
                                <option value="published">Published</option>
                            </select>
                        </div>

                        <div class="gallery-field gallery-full">
                            <label>Announcement Message</label>
                            <textarea id="announcement-message"
                                placeholder="Write your announcement..."
                                required></textarea>
                        </div>

                    </div>

                    <div class="gallery-form-footer">

                        <button type="submit" id="announcement-save-btn">
                            Add Announcement
                        </button>

                        <button type="button" id="announcement-cancel-btn"
                            style="display:none;">
                            Cancel Edit
                        </button>

                    </div>

                    <p id="announcement-feedback"></p>

                </form>

            </div>

            <div class="gallery-header">
                <h3>Announcements Collection</h3>
            </div>

            <div id="announcements-list"></div>

        </div>
    `;

    const announcementForm =
        document.getElementById("announcement-form");

    const announcementFeedback =
        document.getElementById("announcement-feedback");

    const announcementsList =
        document.getElementById("announcements-list");

    const saveButton =
        document.getElementById("announcement-save-btn");

    const cancelButton =
        document.getElementById("announcement-cancel-btn");

    function resetAnnouncementForm() {

        announcementForm.reset();
        editingAnnouncementId = null;

        document.getElementById("announcement-form-heading").textContent =
            "Add New Announcement";

        saveButton.textContent = "Add Announcement";
        cancelButton.style.display = "none";
        announcementFeedback.textContent = "";
    }

    async function fetchAnnouncements() {

        announcementsList.innerHTML =
            "<p>Loading announcements...</p>";

        const { data, error } = await supabaseClient
            .from("announcements")
            .select("*")
            .eq("division", divisionSelect.value)
            .order("created_at", { ascending: false });

        if (error) {
            announcementsList.innerHTML =
                "<p>Unable to load announcements: " +
                escapeHTML(error.message) + "</p>";
            return;
        }

        if (!data || data.length === 0) {
            announcementsList.innerHTML =
                "<p>No announcements added yet.</p>";
            return;
        }

        announcementsList.innerHTML = data.map(item => `
            <div class="gallery-upload-card" style="margin-bottom:20px;">

                <h3>${escapeHTML(item.title)}</h3>

                <p>${escapeHTML(item.message)}</p>

                <p>
                    <strong>Status:</strong>
                    ${escapeHTML(item.status)}
                </p>

                <p>
                    <strong>Created:</strong>
                    ${escapeHTML(
                        item.created_at
                            ? new Date(item.created_at).toLocaleString()
                            : "Not available"
                    )}
                </p>

                <button type="button" data-edit-announcement="${item.id}">
                    Edit Announcement
                </button>

                <button type="button" data-delete-announcement="${item.id}">
                    Delete Announcement
                </button>

            </div>
        `).join("");

        announcementsList.querySelectorAll(
            "[data-edit-announcement]"
        ).forEach(button => {

            button.addEventListener("click", () => {

                const item = data.find(record =>
                    String(record.id) === button.dataset.editAnnouncement
                );

                if (!item) return;

                editingAnnouncementId = item.id;

                document.getElementById("announcement-title").value =
                    item.title || "";

                document.getElementById("announcement-message").value =
                    item.message || "";

                document.getElementById("announcement-status").value =
                    item.status || "draft";

                document.getElementById(
                    "announcement-form-heading"
                ).textContent = "Edit Announcement";

                saveButton.textContent = "Update Announcement";
                cancelButton.style.display = "inline-block";

                announcementFeedback.textContent = "";

                document.getElementById("announcement-form-heading")
                    .scrollIntoView({ behavior: "smooth" });
            });
        });

        announcementsList.querySelectorAll(
            "[data-delete-announcement]"
        ).forEach(button => {

            button.addEventListener("click", async () => {

                if (!confirm("Are you sure you want to delete this announcement?")) {
                    return;
                }

                const { error } = await supabaseClient
                    .from("announcements")
                    .delete()
                    .eq("id", button.dataset.deleteAnnouncement);

                if (error) {
                    alert("Unable to delete announcement: " + error.message);
                    return;
                }

                await fetchAnnouncements();
                await loadStats();
            });
        });
    }

    cancelButton.addEventListener("click", resetAnnouncementForm);

    announcementForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const title =
            document.getElementById("announcement-title").value.trim();

        const message =
            document.getElementById("announcement-message").value.trim();

        const status =
            document.getElementById("announcement-status").value;

        if (!title || !message) {
            announcementFeedback.textContent =
                "Please enter both title and message.";
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {

            const announcementData = {
                title: title,
                message: message,
                status: status,
                division: divisionSelect.value
            };

            let result;

            if (editingAnnouncementId) {

                result = await supabaseClient
                    .from("announcements")
                    .update(announcementData)
                    .eq("id", editingAnnouncementId);

            } else {

                result = await supabaseClient
                    .from("announcements")
                    .insert([announcementData]);
            }

            if (result.error) {
                throw result.error;
            }

            const successMessage = editingAnnouncementId
                ? "Announcement updated successfully!"
                : "Announcement added successfully!";

            resetAnnouncementForm();

            announcementFeedback.textContent = successMessage;

            await fetchAnnouncements();
            await loadStats();

        } catch (error) {

            announcementFeedback.textContent =
                "Error: " + error.message;

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = editingAnnouncementId
                ? "Update Announcement"
                : "Add Announcement";
        }
    });

    await fetchAnnouncements();
}

    // 7. Dashboard navigation
    const menuButtons = document.querySelectorAll("[data-section]");

    menuButtons.forEach(button => {

        button.addEventListener("click", async () => {

            menuButtons.forEach(item => item.classList.remove("active"));
            button.classList.add("active");

            const section = button.dataset.section;

            if (section === "overview") {
                contentArea.innerHTML = `
                    <h2>Welcome, Super Admin!</h2>
                    <p>Manage Arts, Dance and Music from one place.</p>
                `;
            }

           else if (section === "events") {
    await showEvents();
}

else if (section === "gallery") {
    await showGallery();
}

else if (section === "activities") {
    await showActivities();
}

else if (section === "announcements") {
    await showAnnouncements();
}


else {
                contentArea.innerHTML = `
                    <h2>${escapeHTML(button.textContent.trim())}</h2>
                    <p>This management section will be connected next.</p>
                `;
            }
        });
    });

});
