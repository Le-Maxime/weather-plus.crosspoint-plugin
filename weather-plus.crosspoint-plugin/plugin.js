CrossPoint.registerPlugin(async (container, api) => {
	const configPath = api.dir + '/config.json';
	const defaultWorkerUrl = 'https://crosspointer-weather-plugin-ru.le-maxime.workers.dev/weather.bmp';
	container.innerHTML = `
		<h2>Местоположение погоды</h2>
		<p id="weather-location-status">Загрузка сохранённого города…</p>
		<div class="setting-row">
			<span class="setting-name">Поиск города</span>
			<span class="setting-control"><input id="weather-location-query" type="search" placeholder="например, Москва"></span>
		</div>
		<div class="setting-row">
			<span class="setting-name">Результаты</span>
			<span class="setting-control"><select id="weather-location-results" disabled><option value="">Сначала найдите город</option></select></span>
		</div>
		<div class="setting-row">
			<button class="btn-small" id="weather-location-search" type="button">Найти</button>
			<button class="btn-small btn-add" id="weather-location-save" type="button" disabled>Сохранить город</button>
		</div>
		<p>Выберите город из списка и сохраните. Читалка применит его при следующем обновлении экрана сна.</p>
		<div class="setting-row">
			<span class="setting-name">Ориентация</span>
			<span class="setting-control">
				<select id="weather-layout" disabled>
					<option value="horizontal">Горизонтальная</option>
					<option value="vertical">Вертикальная</option>
				</select>
			</span>
		</div>
		<div class="setting-row">
			<span class="setting-name">Формат времени</span>
			<span class="setting-control">
				<select id="weather-time-format" disabled>
					<option value="auto">Авто (по стране)</option>
					<option value="12h">12-часовой</option>
					<option value="24h">24-часовой</option>
				</select>
			</span>
		</div>
		<div class="setting-row">
			<span class="setting-name">Температура</span>
			<span class="setting-control">
				<select id="weather-temperature-unit" disabled>
					<option value="celsius">Цельсий (°C)</option>
					<option value="fahrenheit">Фаренгейт (°F)</option>
				</select>
			</span>
		</div>
		<p>Данные о погоде: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>. Лицензия <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>.</p>
	`;

	const status = container.querySelector('#weather-location-status');
	const query = container.querySelector('#weather-location-query');
	const results = container.querySelector('#weather-location-results');
	const searchButton = container.querySelector('#weather-location-search');
	const saveButton = container.querySelector('#weather-location-save');
	const layout = container.querySelector('#weather-layout');
	const temperatureUnit = container.querySelector('#weather-temperature-unit');
	const timeFormat = container.querySelector('#weather-time-format');
	let selectedPlace = null;
	let savedConfig = {};

	function setStatus(message) {
		status.textContent = message;
	}

	function decodeLocation(value) {
		try {
			return decodeURIComponent(value || '');
		} catch {
			return value || '';
		}
	}

	async function loadConfig() {
		try {
			const response = await fetch('/download?path=' + encodeURIComponent(configPath));
			if (!response.ok) return null;
			return await response.json();
		} catch {
			return null;
		}
	}

	searchButton.addEventListener('click', async () => {
		const searchTerm = query.value.trim();
		if (searchTerm.length < 2) {
			setStatus('Введите хотя бы две буквы для поиска.');
			return;
		}

		searchButton.disabled = true;
		saveButton.disabled = true;
		selectedPlace = null;
		results.disabled = true;
		results.replaceChildren(new Option('Поиск…', ''));
		setStatus('Ищем города в Open-Meteo…');

		try {
			const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
			url.searchParams.set('name', searchTerm);
			url.searchParams.set('count', '10');
			url.searchParams.set('language', 'ru');
			url.searchParams.set('format', 'json');
			const response = await api.relay('GET', url.toString(), { Accept: 'application/json' }, '');
			if (response.status < 200 || response.status >= 300) {
				throw new Error('HTTP ' + response.status);
			}
			const data = JSON.parse(response.body || '{}');
			const places = Array.isArray(data.results) ? data.results : [];
			results.replaceChildren();
			if (!places.length) {
				results.add(new Option('Ничего не найдено', ''));
				setStatus('Города не найдены. Попробуйте другое написание.');
				return;
			}

			results.add(new Option('Выберите город…', ''));
			for (const place of places) {
				if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) continue;
				const details = [place.admin1, place.country].filter(Boolean).join(', ');
				const label = details ? place.name + ' — ' + details : place.name;
				const option = new Option(label, String(places.indexOf(place)));
				results.add(option);
			}
			results.disabled = false;
			results._weatherPlaces = places;
			setStatus('Выберите подходящий город из списка.');
		} catch (error) {
			results.replaceChildren(new Option('Ошибка поиска', ''));
			setStatus('Не удалось выполнить поиск: ' + error.message);
		} finally {
			searchButton.disabled = false;
		}
	});

	results.addEventListener('change', () => {
		const places = results._weatherPlaces || [];
		selectedPlace = results.value === '' ? null : places[Number(results.value)] || null;
		saveButton.disabled = !selectedPlace;
	});

	query.addEventListener('keydown', (event) => {
		if (event.key === 'Enter') searchButton.click();
	});

	saveButton.addEventListener('click', async () => {
		if (!selectedPlace) return;
		saveButton.disabled = true;
		setStatus('Сохранение города…');
		try {
			const config = {
				...savedConfig,
				// device.json template substitutions use string-valued config entries.
				latitude: String(selectedPlace.latitude),
				longitude: String(selectedPlace.longitude),
				// Event URL templates do not escape query delimiters, so store the label URI-encoded.
				city: encodeURIComponent(selectedPlace.name),
				country_code: selectedPlace.country_code || savedConfig.country_code || 'RU',
			};
			await api.writeFile(configPath, btoa(JSON.stringify(config)));
			savedConfig = config;
			setStatus('Сохранено: ' + selectedPlace.name + '. Обновится при следующем уходе в сон.');
		} catch (error) {
			setStatus('Не удалось сохранить город: ' + error.message);
			saveButton.disabled = false;
		}
	});

	temperatureUnit.addEventListener('change', async () => {
		const previousUnit = savedConfig.unit === 'fahrenheit' ? 'fahrenheit' : 'celsius';
		const config = {
			latitude: String(savedConfig.latitude ?? 55.7558),
			longitude: String(savedConfig.longitude ?? 37.6173),
			city: savedConfig.city || encodeURIComponent('Москва'),
			...savedConfig,
			unit: temperatureUnit.value,
		};
		try {
			await api.writeFile(configPath, btoa(JSON.stringify(config)));
			savedConfig = config;
			const locationName = decodeLocation(savedConfig.city || 'Москва');
			setStatus('Единицы температуры сохранены для: ' + locationName + '. Обновится при следующем уходе в сон.');
		} catch (error) {
			temperatureUnit.value = previousUnit;
			setStatus('Не удалось сохранить единицы температуры: ' + error.message);
		}
	});

	timeFormat.addEventListener('change', async () => {
		const previousFormat = ['auto', '12h', '24h'].includes(savedConfig.time_format) ? savedConfig.time_format : 'auto';
		const config = {
			...savedConfig,
			time_format: timeFormat.value,
		};
		try {
			await api.writeFile(configPath, btoa(JSON.stringify(config)));
			savedConfig = config;
			setStatus('Формат времени сохранён. Обновится при следующем уходе в сон.');
		} catch (error) {
			timeFormat.value = previousFormat;
			setStatus('Не удалось сохранить формат времени: ' + error.message);
		}
	});

	layout.addEventListener('change', async () => {
		const previousLayout = savedConfig.layout === 'vertical' ? 'vertical' : 'horizontal';
		const config = {
			...savedConfig,
			layout: layout.value,
		};
		try {
			await api.writeFile(configPath, btoa(JSON.stringify(config)));
			savedConfig = config;
			setStatus('Ориентация сохранена. Обновится при следующем уходе в сон.');
		} catch (error) {
			layout.value = previousLayout;
			setStatus('Не удалось сохранить ориентацию: ' + error.message);
		}
	});

	const saved = await loadConfig();
	savedConfig = saved || {};
	let configMigrationFailed = false;
	let configChanged = false;
	if (typeof savedConfig.city !== 'string' && typeof savedConfig.location === 'string') {
		savedConfig.city = savedConfig.location;
		configChanged = true;
	}
	if (Object.prototype.hasOwnProperty.call(savedConfig, 'location')) {
		delete savedConfig.location;
		configChanged = true;
	}
	if (typeof savedConfig.worker_url !== 'string' || !savedConfig.worker_url.trim()) {
		savedConfig.worker_url = defaultWorkerUrl;
		configChanged = true;
	}
	if (savedConfig.layout !== 'horizontal' && savedConfig.layout !== 'vertical') {
		savedConfig.layout = 'horizontal';
		configChanged = true;
	}
	if (configChanged) {
		try {
			await api.writeFile(configPath, btoa(JSON.stringify(savedConfig)));
		} catch {
			configMigrationFailed = true;
		}
	}
	temperatureUnit.value = savedConfig.unit === 'fahrenheit' ? 'fahrenheit' : 'celsius';
	temperatureUnit.disabled = false;
	timeFormat.value = ['12h', '24h'].includes(savedConfig.time_format) ? savedConfig.time_format : 'auto';
	timeFormat.disabled = false;
	layout.value = savedConfig.layout;
	layout.disabled = false;
	if (configMigrationFailed) {
		setStatus('Не удалось обновить config.json на SD-карте. Настройки могут не примениться.');
	} else if (saved && Number.isFinite(Number(saved.latitude)) && Number.isFinite(Number(saved.longitude))) {
		setStatus('Текущий город: ' + decodeLocation(savedConfig.city || 'Москва') + '. Ниже можно выбрать другой.');
	} else {
		setStatus('Пока используется Москва — выберите свой город ниже.');
	}
});
