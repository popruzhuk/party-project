// Отримання CSRF токена
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

const csrftoken = getCookie('csrftoken');

// Оновлення кількості товару
function updateQuantity(productId, change) {
    const cartItem = document.querySelector(`.cart-item[data-product-id="${productId}"]`);
    const quantityElement = cartItem.querySelector('.quantity-value');
    let currentQuantity = parseInt(quantityElement.textContent);
    let newQuantity = currentQuantity + change;

    if (newQuantity < 1) newQuantity = 1;

    fetch('/basket/update/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-CSRFToken': csrftoken
        },
        body: `product_id=${productId}&quantity=${newQuantity}`
    })
    .then(response => response.json())
    .then(data => {
        if (data.status === 'success') {
            quantityElement.textContent = newQuantity;
            cartItem.querySelector('.cart-item-price').textContent = data.item_price + ' ₴';
            document.querySelector('.cart-total-price').textContent = data.total_price;
            updateCartBadge(data.total_items);
            updateMinusButtonColor(cartItem.querySelector('.quantity-minus'), newQuantity);
        } else {
            alert(data.message || 'Помилка оновлення кошика');
        }
    });
}

// Видалення товару з кошика
function removeFromBasket(productId) {
    if (!confirm('Видалити товар з кошика?')) return;

    fetch('/basket/remove/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-CSRFToken': csrftoken
        },
        body: `product_id=${productId}`
    })
    .then(response => response.json())
    .then(data => {
        if (data.status === 'success') {
            const cartItem = document.querySelector(`.cart-item[data-product-id="${productId}"]`);
            cartItem.remove();

            document.querySelector('.cart-total-price').textContent = data.total_price;
            updateCartBadge(data.total_items);

            if (data.is_empty) {
                location.reload();
            }
        }
    });
}

// Очищення кошика
function clearBasket() {
    if (!confirm('Очистити весь кошик?')) return;

    fetch('/basket/clear/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-CSRFToken': csrftoken
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.status === 'success') {
            location.reload();
        }
    });
}

// Оновлення бейджа кошика в хедері
function updateCartBadge(count) {
    const badge = document.querySelector('.cart-icon .badge');
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }
}

// Оновлення кольору кнопки мінус
function updateMinusButtonColor(button, quantity) {
    const path = button.querySelector('path');
    if (path) {
        path.setAttribute('stroke', quantity > 1 ? '#C41F7B' : '#8B8B8B');
    }
}

// Ініціалізація подій
document.addEventListener('DOMContentLoaded', function() {
    // Кнопки збільшення/зменшення
    document.querySelectorAll('.quantity-minus').forEach(button => {
        button.addEventListener('click', () => {
            const productId = button.dataset.productId;
            updateQuantity(productId, -1);
        });
    });

    document.querySelectorAll('.quantity-plus').forEach(button => {
        button.addEventListener('click', () => {
            const productId = button.dataset.productId;
            updateQuantity(productId, 1);
        });
    });

    // Кнопки видалення
    document.querySelectorAll('.cart-item-remove').forEach(button => {
        button.addEventListener('click', () => {
            const productId = button.dataset.productId;
            removeFromBasket(productId);
        });
    });

    // Ініціалізація кольорів кнопок мінус
    document.querySelectorAll('.cart-item').forEach(item => {
        const quantity = parseInt(item.querySelector('.quantity-value').textContent);
        const minusButton = item.querySelector('.quantity-minus');
        updateMinusButtonColor(minusButton, quantity);
    });
});


document.querySelectorAll('.marketItemBuy').forEach(button => {
    button.addEventListener('click', function(e) {
        e.preventDefault();

        const productId = this.dataset.productId;

        fetch('/basket/add/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'X-CSRFToken': getCookie('csrftoken'),
            },
            body: `product_id=${productId}&quantity=1`
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                showToast('Товар додано до кошика');
                updateCartBadge(data.total_items);  // якщо така функція є
            } else {
                alert(data.message || 'Не вдалося додати товар');
            }
        });
    });
});

function showToast(message, duration = 3000) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);

    // Плавне появлення
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    // Зникнення через duration мс
    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => toast.remove(), 300); // дочекатися анімації
    }, duration);
}
