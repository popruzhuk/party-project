document.addEventListener('DOMContentLoaded', function() {
    const deliveryRadios = document.querySelectorAll('input[name="delivery"]');
    const citySelect = document.getElementById('city-select');
    const branchSelect = document.getElementById('branch-select');
    const branchWrapper = document.getElementById('branch-wrapper');
    const deliveryAddressFieldset = document.getElementById('delivery-address');
    const pickupLocationFieldset = document.getElementById('pickup-location-fieldset');
    const pickupLocationSelect = document.getElementById('pickup-location-select');
    const pickupScheduleInfo = document.getElementById('pickup-schedule-info');


    // Функція для показу/приховування повідомлення про доставку
    function toggleDeliveryNote() {
        const selectedDelivery = $('input[name="delivery"]:checked').val();
        const deliveryNote = $('#delivery-note');
        const deliveryTitle = $('#delivery-title');

        if (selectedDelivery === 'nova-poshta' || selectedDelivery === 'ukrposhta') {
            deliveryNote.show();
            deliveryTitle.text('Доставка (орієнтовно):');
        } else {
            deliveryNote.hide();
            deliveryTitle.text('Доставка:');
        }
    }

    $(document).ready(function() {
        // Виклик функції при зміні типу доставки
        $('input[name="delivery"]').on('change', function() {
            toggleDeliveryNote();
        });
        $('input[name="payment_method"]').on('change', function() {
            calculateDelivery();
        });
    });

    // Ініціалізація Select2 для міст
    function initCitySelect2(deliveryType) {
        // Знищуємо попередню ініціалізацію Select2, якщо вона була
        if ($(citySelect).hasClass('select2-hidden-accessible')) {
            $(citySelect).select2('destroy');
        }

        // Очищаємо select
        $(citySelect).empty().append('<option value="">Оберіть місто</option>');

        // Визначаємо URL для API
        let apiUrl = '';
        if (deliveryType === 'nova-poshta') {
            apiUrl = '/api/cities/novaposhta/';
        } else if (deliveryType === 'ukrposhta') {
            apiUrl = '/api/cities/ukrposhta/';
        } else {
            return;
        }

        // Ініціалізуємо Select2 з AJAX
        $(citySelect).select2({
            placeholder: 'Почніть вводити назву міста...',
            dropdownParent: $('#delivery-address'),
            minimumInputLength: 2,
            language: {
                inputTooShort: function() {
                    return 'Введіть мінімум 2 символи';
                },
                noResults: function() {
                    return 'Нічого не знайдено';
                },
                searching: function() {
                    return 'Пошук...';
                }
            },
            ajax: {
                url: apiUrl,
                dataType: 'json',
                delay: 300,
                data: function(params) {
                    return {
                        findByString: params.term
                    };
                },
                processResults: function(data) {
                    return {
                        results: data.cities.map(city => ({
                            id: city.value,
                            text: city.name,
                            districtId: city.district_id || '',
                            regionId: city.region_id || ''
                        }))
                    };
                },
                cache: true
            }
        });

        // Обробка вибору міста
        $(citySelect).on('select2:select', function(e) {
            const data = e.params.data;
            document.getElementById('city-name').value = data.text;
            document.getElementById('branch-name').value = '';

            // Зберігаємо додаткові дані для Укрпошти
            if (data.districtId) {
                this.dataset.districtId = data.districtId;
            }
            if (data.regionId) {
                this.dataset.regionId = data.regionId;
            }

            // Показуємо вибір відділень
            if (this.value) {
                branchWrapper.style.display = 'block';
                initBranchSelect2(deliveryType, this.value);
            } else {
                branchWrapper.style.display = 'none';
            }

            // Оновлюємо вартість доставки
            calculateDelivery();
        });
    }

    // Ініціалізація Select2 для відділень
    function initBranchSelect2(deliveryType, cityRef) {
        // Знищуємо попередню ініціалізацію Select2
        if ($(branchSelect).hasClass('select2-hidden-accessible')) {
            $(branchSelect).select2('destroy');
        }

        // Очищаємо select
        $(branchSelect).empty().append('<option value="">Оберіть відділення</option>');

        // Визначаємо URL для API
        let apiUrl = '';
        let ajaxData = {};

        if (deliveryType === 'nova-poshta') {
            apiUrl = '/api/warehouses/novaposhta/';
            ajaxData = {
                cityRef: cityRef
            };
        } else if (deliveryType === 'ukrposhta') {
            apiUrl = '/api/warehouses/ukrposhta/';
            ajaxData = {
                cityId: cityRef,
                districtId: citySelect.dataset.districtId || '',
                regionId: citySelect.dataset.regionId || ''
            };
        }

        // Ініціалізуємо Select2
        $(branchSelect).select2({
            placeholder: 'Почніть вводити номер або адресу відділення...',
            dropdownParent: $(branchSelect).parent(),
            minimumInputLength: 0,
            language: {
                inputTooShort: function() {
                    return 'Натисніть для перегляду всіх відділень';
                },
                noResults: function() {
                    return 'Відділення не знайдено';
                },
                searching: function() {
                    return 'Завантаження...';
                }
            },
            ajax: {
                url: apiUrl,
                dataType: 'json',
                delay: 300,
                data: function(params) {
                    // Додаємо пошуковий запит до основних параметрів
                    return Object.assign({}, ajaxData, {
                        search: params.term || ''
                    });
                },
                processResults: function(data) {
                    let results = [];

                    if (data.warehouses && data.warehouses.length > 0) {
                        results = data.warehouses.map(warehouse => ({
                            id: warehouse.value,
                            text: warehouse.name,
                            postcode: warehouse.postcode || ''
                        }));
                    }

                    return { results: results };
                },
                cache: true
            },
            // Дозволяємо завантажувати всі результати при кліку
            allowClear: true,
            // Фільтрація на стороні клієнта для локального пошуку
            matcher: function(params, data) {
                // Якщо немає пошукового запиту, показуємо всі
                if ($.trim(params.term) === '') {
                    return data;
                }

                // Пошук по тексту
                if (data.text.toLowerCase().indexOf(params.term.toLowerCase()) > -1) {
                    return data;
                }

                return null;
            }
        });

        // Обробка вибору відділення
        $(branchSelect).on('select2:select', function(e) {
            const data = e.params.data;
            document.getElementById('branch-name').value = data.text;

            // Зберігаємо поштовий індекс для Укрпошти
            if (data.postcode) {
                this.dataset.postcode = data.postcode;
            }

            // Перераховуємо доставку для Укрпошти
            if (deliveryType === 'ukrposhta') {
                calculateDelivery();
            }
        });

        // Відкриваємо dropdown автоматично для зручності
        $(branchSelect).select2('open');
    }

    // Обробка зміни способу доставки
    deliveryRadios.forEach(radio => {
        radio.addEventListener('change', handleDeliveryChange);
    });

    function handleDeliveryChange() {
        const selectedDelivery = document.querySelector('input[name="delivery"]:checked').value;

        toggleDeliveryNote();

        // Знищуємо Select2 перед приховуванням
        if ($(citySelect).hasClass('select2-hidden-accessible')) {
            $(citySelect).select2('destroy');
        }
        if ($(branchSelect).hasClass('select2-hidden-accessible')) {
            $(branchSelect).select2('destroy');
        }

        // Показуємо/ховаємо блоки в залежності від типу доставки
        if (selectedDelivery === 'self-pickup') {
            deliveryAddressFieldset.style.display = 'none';
            pickupLocationFieldset.style.display = 'block';
            citySelect.required = false;
            pickupLocationSelect.required = true;
            // Очищаємо поля міста та відділення
            citySelect.value = '';
            branchSelect.value = '';
            document.getElementById('city-name').value = '';
            document.getElementById('branch-name').value = '';
        } else {
            deliveryAddressFieldset.style.display = 'block';
            pickupLocationFieldset.style.display = 'none';
            citySelect.required = true;
            pickupLocationSelect.required = false;
            // Ініціалізуємо Select2 для міст
            initCitySelect2(selectedDelivery);
        }

        // Приховуємо відділення
        branchWrapper.style.display = 'none';

        // Перераховуємо вартість доставки
        calculateDelivery();
    }

    // Обробка вибору пункту самовивозу
    pickupLocationSelect.addEventListener('change', function() {
        const selectedOption = this.options[this.selectedIndex];

        if (this.value) {
            // Показуємо інформацію про розклад
            const schedule = selectedOption.dataset.schedule;
            pickupScheduleInfo.innerHTML = `<strong>Графік роботи:</strong> ${schedule}`;
            pickupScheduleInfo.style.display = 'block';
        } else {
            pickupScheduleInfo.style.display = 'none';
        }

        // Перераховуємо доставку (для самовивозу має бути 0)
        calculateDelivery();
    });

    // Розрахунок вартості доставки
    function calculateDelivery() {
        const selectedDelivery = document.querySelector('input[name="delivery"]:checked').value;
        const orderSum = parseFloat(document.getElementById('order-amount').textContent);

        const selectedPayment = document.querySelector('input[name="payment_method"]:checked').value;
        const isCOD = selectedPayment === 'upon_receipt'; // післяплата

        // Для самовивозу доставка безкоштовна
        if (selectedDelivery === 'self-pickup') {
            document.getElementById('delivery-cost').textContent = '0 грн';
            document.getElementById('grand-total').textContent = orderSum + ' грн';
            return;
        }

        // Базові параметри
        const params = new URLSearchParams({
            method: selectedDelivery,
            orderSum: orderSum,
            isCOD: isCOD
        });

        // Додаткові параметри в залежності від способу доставки
        if (selectedDelivery === 'nova-poshta' && citySelect.value) {
            params.append('destinationIdentifier', citySelect.value);
        } else if (selectedDelivery === 'ukrposhta' && branchSelect.value) {
            // Для Укрпошти потрібен поштовий індекс з відділення
            const selectedWarehouse = branchSelect.selectedOptions[0];
            if (selectedWarehouse && branchSelect.dataset.postcode) {
                params.append('destinationIdentifier', branchSelect.dataset.postcode);
            }
        }

        fetch(`/api/delivery/calculate/?${params}`)
            .then(response => response.json())
            .then(data => {
                document.getElementById('delivery-cost').textContent = data.delivery_cost + ' грн';
                document.getElementById('grand-total').textContent = orderSum + ' грн';
            })
            .catch(error => {
                console.error('Error calculating delivery:', error);
                document.getElementById('delivery-cost').textContent = 'Помилка розрахунку';
            });
    }

    // Обробка форми перед відправкою
    document.getElementById('checkout-form').addEventListener('submit', function(e) {
        const selectedDelivery = document.querySelector('input[name="delivery"]:checked').value;

        if (selectedDelivery === 'self-pickup') {
            // Для самовивозу передаємо адресу локації в поле address
            const pickupAddress = pickupLocationSelect.value;

            // Створюємо приховане поле для адреси, якщо його ще немає
            let addressInput = document.querySelector('input[name="address"]');
            if (!addressInput) {
                addressInput = document.createElement('input');
                addressInput.type = 'hidden';
                addressInput.name = 'address';
                this.appendChild(addressInput);
            }
            addressInput.value = pickupAddress;

            // Очищаємо city та branch для самовивозу
            document.getElementById('city-name').value = '';
            document.getElementById('branch-name').value = '';
        }
    });

    // Початкова ініціалізація
    handleDeliveryChange();

});