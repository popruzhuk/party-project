function getSliderData(sliderId) {
    const slider = document.getElementById(sliderId);
    const min = parseInt(slider.dataset.min) || 0;
    const max = parseInt(slider.dataset.max) || 99999;
    return { min, max };
}

function initSlider(sliderId, priceFromId, priceToId) {
    const slider = document.getElementById(sliderId);
    const priceFrom = document.getElementById(priceFromId);
    const priceTo = document.getElementById(priceToId);

    if (!slider || !priceFrom || !priceTo) return;

    const { min: minValue, max: maxValue } = getSliderData(sliderId);

    let minPrice = parseInt(priceFrom.value) || minValue;
    let maxPrice = parseInt(priceTo.value) || maxValue;

    const handle1 = document.createElement('div');
    handle1.className = 'slider-handle';
    const handle2 = document.createElement('div');
    handle2.className = 'slider-handle';
    const range = document.createElement('div');
    range.className = 'slider-range';
    slider.append(handle1, handle2, range);

    function updateRange() {
        const p1 = ((minPrice - minValue) / (maxValue - minValue)) * 100;
        const p2 = ((maxPrice - minValue) / (maxValue - minValue)) * 100;
        handle1.style.left = p1 + '%';
        handle2.style.left = p2 + '%';
        range.style.left = p1 + '%';
        range.style.width = (p2 - p1) + '%';
    }
    updateRange();

    function startDragging(e) {
        e.preventDefault();
        const isFirst = e.target === handle1;
        function onMove(ev) {
            const rect = slider.getBoundingClientRect();
            const x = ev.type.includes('mouse') ? ev.clientX : ev.touches[0].clientX;
            const pct = (x - rect.left) / rect.width;
            const value = Math.round(pct * (maxValue - minValue) + minValue);
            if (isFirst) {
                minPrice = Math.min(Math.max(minValue, value), maxPrice - 1);
                priceFrom.value = minPrice;
            } else {
                maxPrice = Math.max(Math.min(maxValue, value), minPrice + 1);
                priceTo.value = maxPrice;
            }
            updateRange();
        }
        function stop() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('touchmove', onMove);
            document.removeEventListener('mouseup', stop);
            document.removeEventListener('touchend', stop);
        }
        document.addEventListener('mousemove', onMove);
        document.addEventListener('touchmove', onMove);
        document.addEventListener('mouseup', stop);
        document.addEventListener('touchend', stop);
    }

    handle1.addEventListener('mousedown', startDragging);
    handle2.addEventListener('mousedown', startDragging);
    handle1.addEventListener('touchstart', startDragging);
    handle2.addEventListener('touchstart', startDragging);

    priceFrom.addEventListener('change', function () {
        minPrice = parseInt(priceFrom.value) || minValue;
        updateRange();
    });
    priceTo.addEventListener('change', function () {
        maxPrice = parseInt(priceTo.value) || maxValue;
        updateRange();
    });
}

// Ініціалізуємо обидва повзунки
const slider1 = document.getElementById('slider1');
if (slider1) {
    const min1 = parseInt(slider1.dataset.min);
    const max1 = parseInt(slider1.dataset.max);
    initSlider('slider1', 'priceFrom1', 'priceTo1', min1, max1);
}

const slider2 = document.getElementById('slider2');
if (slider2) {
    const min2 = parseInt(slider2.dataset.min);
    const max2 = parseInt(slider2.dataset.max);
    initSlider('slider2', 'priceFrom2', 'priceTo2', min2, max2);
}
