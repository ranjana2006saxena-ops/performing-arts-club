
document.addEventListener("DOMContentLoaded", async () => {

    const params = new URLSearchParams(window.location.search);

    const division = params.get("division") || "arts";
    const session = params.get("session");

    const title = document.getElementById("selected-session-title");
    const description = document.getElementById("selected-session-description");
    const container = document.getElementById("session-events-container");

    const validDivisions = ["arts", "dance", "music"];
    const validSessions = ["2023-24", "2024-25", "2025-26", "2026-27"];

    if (!title || !description || !container) return;

    if (!validDivisions.includes(division) || !validSessions.includes(session)) {
        title.textContent = "Explore Our Events";
        description.textContent = "Select a session above to explore its events.";
        return;
    }

    const sessionLabel = session.replace("-", "–");

    const divisionName = {
        arts: "Performing Arts",
        dance: "Dance Club",
        music: "Music Club"
    };

    title.textContent = `${sessionLabel} Events`;
    description.textContent = `Explore ${divisionName[division]} events from ${sessionLabel}.`;

    container.textContent = "Loading events...";

    try {

        const { data: events, error } = await supabaseClient
            .from("events")
            .select("*")
            .eq("division", division)
            .eq("session", session)
            .eq("status", "published")
            .order("event_date", { ascending: false });

        if (error) throw error;

        container.innerHTML = "";

        if (!events || events.length === 0) {
            container.textContent = "No published events found for this session yet.";
            return;
        }

        events.forEach(event => {

            const card = document.createElement("div");
            card.className = "event-card";

            const heading = document.createElement("h3");
            heading.textContent = event.title || "Untitled Event";

            const eventDescription = document.createElement("p");
            eventDescription.textContent = event.description || "";

            const details = document.createElement("p");

            const eventDate = event.event_date
                ? new Date(event.event_date + "T00:00:00").toLocaleDateString("en-IN")
                : "";

            details.textContent = [
                eventDate,
                event.venue
            ].filter(Boolean).join(" • ");

            card.appendChild(heading);
            card.appendChild(eventDescription);
            card.appendChild(details);

            container.appendChild(card);

        });

    } catch (error) {

        console.error("Events loading error:", error);
        container.textContent = "Unable to load events. Please try again later.";

    }

});
