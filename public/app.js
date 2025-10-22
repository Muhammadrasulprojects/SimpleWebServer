fetch('/time.json')
    .then(response => {
        if (!response.ok) throw new Error('no time');
        return response.json();
    })
    .then(data => {
        const el = document.getElementById('time');
        el.textContent = 'Server time: ' + data.time;
    })
    .catch(() => {
        const el = document.getElementById('time');
        el.textContent = "Couldn't fetch time";
    });
