// Último arquivo a carregar: só começa quando todos os módulos já se registraram em MODS.
iniciar();
if ("serviceWorker" in navigator && !window.__mockSb) navigator.serviceWorker.register("sw.js").catch(() => {});
