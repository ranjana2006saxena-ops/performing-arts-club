/* ITM MUSIC CLUB — INTRO, MOBILE MENU & SCROLL REVEALS */

document.addEventListener("DOMContentLoaded", () => {

    const intro = document.getElementById("musicIntro");
    const skip = document.getElementById("introSkip");
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    // CINEMATIC INTRO
    if (intro) {

        document.body.classList.add("intro-open");

        let closed = false;

        const closeIntro = () => {

            if (closed) return;

            closed = true;

            intro.classList.add("is-hidden");

            document.body.classList.remove("intro-open");

            window.setTimeout(() => {
                intro.remove();
            }, 950);
        };

        const introTimer = window.setTimeout(closeIntro, 4200);

        if (skip) {
            skip.addEventListener("click", () => {
                window.clearTimeout(introTimer);
                closeIntro();
            });
        }

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            window.clearTimeout(introTimer);
            closeIntro();
        }
    }


    // MOBILE NAVIGATION
    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", () => {

            const isOpen = navLinks.classList.toggle("open");

            menuToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Close navigation" : "Open navigation"
            );

            menuToggle.textContent = isOpen ? "×" : "☰";
        });


        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                navLinks.classList.remove("open");

                menuToggle.setAttribute("aria-expanded", "false");

                menuToggle.setAttribute(
                    "aria-label",
                    "Open navigation"
                );

                menuToggle.textContent = "☰";
            });

        });
    }


    // SCROLL REVEAL ANIMATION
    const revealItems = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(
            (entries, currentObserver) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add("is-visible");

                        currentObserver.unobserve(entry.target);
                    }

                });

            },
            {
                threshold: 0.12
            }
        );

        revealItems.forEach(item => {
            observer.observe(item);
        });

    } else {

        revealItems.forEach(item => {
            item.classList.add("is-visible");
        });

    }

});