(function() {
    const userEmail = localStorage.getItem('userEmail');
    if (!userEmail) {
        window.location.replace('login.html');
    }
})();