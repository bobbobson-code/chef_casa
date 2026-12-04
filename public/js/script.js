// AOS
AOS.init({
    duration: 800,
    once: true
});

// GSAP
const tl = gsap.timeline();

gsap.to(".letreiro", {
    xPercent: -50,
    duration: 15,
    ease: "none",
    repeat: -1
});

tl.to("#titulo", {
    scale: 1.2,
    duration: 1.5,
    ease: "power3.out"
})

.to(".hero-text", {
    opacity: 1,
    y: -10,
    duration: 0.8,
    stagger: 0.2
});