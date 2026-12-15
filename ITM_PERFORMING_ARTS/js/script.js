
document.addEventListener("DOMContentLoaded", function () {

  
/* =================================
   CINEMATIC ARTS INTRO
================================= */

const artsIntro = document.getElementById("artsIntro");
const skipIntroButton = document.getElementById("skipArtsIntro");

if (artsIntro) {

    document.body.classList.add("arts-intro-active");

    let introClosed = false;
    let introTimer;

    function closeArtsIntro() {

        if (introClosed) return;

        introClosed = true;
        clearTimeout(introTimer);

        artsIntro.classList.add("is-hidden");

        document.body.classList.remove("arts-intro-active");

        // Remove overlay after fade-out
        setTimeout(function () {
            artsIntro.remove();
        }, 1100);
    }

    // Automatically close after 6 seconds
    introTimer = setTimeout(closeArtsIntro, 6000);

    // Skip intro button
    if (skipIntroButton) {
        skipIntroButton.addEventListener("click", closeArtsIntro);
    }
}


    /* =================================
       HERO SLIDESHOW
    ================================= */

    const heroSection = document.querySelector(".hero");
    const slides = heroSection
        ? heroSection.querySelectorAll(".hero-slide")
        : [];

    const dots = heroSection
        ? heroSection.querySelectorAll(".slide-dot")
        : [];

    const prevButton = heroSection
        ? heroSection.querySelector(".hero-prev")
        : null;

    const nextButton = heroSection
        ? heroSection.querySelector(".hero-next")
        : null;

    let currentSlide = 0;
    let slideInterval;

    function showSlide(index) {

        if (slides.length === 0) return;

        slides.forEach(function (slide) {
            slide.classList.remove("active");
        });

        dots.forEach(function (dot) {
            dot.classList.remove("active");
        });

        currentSlide = (index + slides.length) % slides.length;

        slides[currentSlide].classList.add("active");

        if (dots[currentSlide]) {
            dots[currentSlide].classList.add("active");
        }
    }

    function nextSlide() {
        showSlide(currentSlide + 1);
    }

    function previousSlide() {
        showSlide(currentSlide - 1);
    }

    function startSlideshow() {

        clearInterval(slideInterval);

        if (slides.length > 1) {
            slideInterval = setInterval(nextSlide, 5000);
        }
    }

    if (slides.length > 0) {

        showSlide(0);
        startSlideshow();

        if (nextButton) {
            nextButton.addEventListener("click", function () {
                nextSlide();
                startSlideshow();
            });
        }

        if (prevButton) {
            prevButton.addEventListener("click", function () {
                previousSlide();
                startSlideshow();
            });
        }

        dots.forEach(function (dot, index) {
            dot.addEventListener("click", function () {
                showSlide(index);
                startSlideshow();
            });
        });
    }


    /* =================================
       MOBILE NAVIGATION
    ================================= */

    const menuButton = document.getElementById("menuToggle");
    const navigation =
        document.getElementById("navLinks") ||
        document.querySelector(".nav-links") ||
        document.querySelector(".main-nav");

    if (menuButton && navigation) {

        menuButton.addEventListener("click", function () {

            const isOpen = navigation.classList.toggle("show-menu");

            // Support the older main-nav class if used elsewhere
            navigation.classList.toggle("show", isOpen);

            menuButton.setAttribute("aria-expanded", isOpen);

            menuButton.textContent = isOpen ? "✕" : "☰";
        });

        navigation.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function () {

                // Close menu after selecting a navigation link
                navigation.classList.remove("show-menu");
                navigation.classList.remove("show");

                menuButton.setAttribute("aria-expanded", "false");
                menuButton.textContent = "☰";
            });
        });
    }

});

/* ============================================
   ITM DANCE CLUB INTRO CONTROLLER
============================================ */

document.addEventListener("DOMContentLoaded", function () {

    const intro = document.getElementById("danceIntro");
    const skipButton = document.getElementById("introSkip");

    if (!intro) return;

    document.body.classList.add("intro-active");

    let introFinished = false;

    function closeIntro() {

        if (introFinished) return;

        introFinished = true;

        intro.classList.add("intro-hide");

        document.body.classList.remove("intro-active");

        setTimeout(function () {
            intro.remove();
        }, 1100);
    }

    // Automatically open the homepage after intro

    const introTimer = setTimeout(closeIntro, 3200);

    // Allow visitors to skip the animation

    if (skipButton) {

        skipButton.addEventListener("click", function () {

            clearTimeout(introTimer);
            closeIntro();

        });

    }

    // Respect reduced-motion preferences

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        clearTimeout(introTimer);
        closeIntro();
    }

});

/* ==========================================
   ITM MUSIC CLUB INTRO ANIMATION
========================================== */

document.addEventListener("DOMContentLoaded", function () {

    const intro = document.getElementById("musicIntro");
    const skipButton = document.getElementById("musicIntroSkip");

    if (!intro) return;

    let introClosed = false;

    document.body.style.overflow = "hidden";

    function closeMusicIntro() {

        if (introClosed) return;

        introClosed = true;

        intro.classList.add("hide-intro");

        document.body.style.overflow = "";

        setTimeout(function () {
            intro.remove();
        }, 1100);
    }

    const introTimer = setTimeout(closeMusicIntro, 4200);

    if (skipButton) {
        skipButton.addEventListener("click", function () {
            clearTimeout(introTimer);
            closeMusicIntro();
        });
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        clearTimeout(introTimer);
        closeMusicIntro();
    }

});
