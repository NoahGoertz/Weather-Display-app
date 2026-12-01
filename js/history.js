
 // Historical Weather Comparison
 // Used to compare temperature trends across different years.

 const historyYear = document.querySelector("#historyYear");
 const historyPeriod = document.querySelector("#historyPeriod");
 const compareButton = document.querySelector("#compareHistory");
 const historyStatus = document.querySelector("#historyStatus");
 const historyResult = document.querySelector("#historyResult");
 const historyDates = document.querySelector("#historyDates");
 const historyCanvas = document.querySelector("#graph");

 const locationText = document.querySelector("#location");
 const weatherResult = document.querySelector("#result");

 let historyChart = null;

 const yearColors = [
     "red",
     "blue",
     "green",
     "orange",
     "purple",
     "brown"
 ];

 // Used to format a date as YYYY-MM-DD
 function formatHistoryDate(date) {
     return date.toISOString().slice(0, 10);
 }

 // Used to calculate the date range for a given year
 function getHistoryDates(dateText, year, period) {
     const parts = dateText.split("-").map(Number);
     const month = parts[1] - 1;
     const day = parts[2];

     const lastDay = new Date(
         Date.UTC(year, month + 1, 0)
     ).getUTCDate();

     const date = new Date(
         Date.UTC(year, month, Math.min(day, lastDay))
     );

     let start = new Date(date);
     let end = new Date(date);

     if (period === "week") {
         const weekday = (date.getUTCDay() + 6) % 7;

         start.setUTCDate(start.getUTCDate() - weekday);

         end = new Date(start);
         end.setUTCDate(end.getUTCDate() + 6);
     }

     if (period === "month") {
         start = new Date(Date.UTC(year, month, 1));
         end = new Date(Date.UTC(year, month + 1, 0));
     }

     return {
         start: formatHistoryDate(start),
         end: formatHistoryDate(end)
     };
 }

 // Used to retrieve hourly or daily temperatures
 async function getYearTemperatures(place, year, currentYear,
                                    dateText, period) {

     const dates = getHistoryDates(dateText, year, period);
     const isCurrentYear = year === currentYear;

     const endpoint = isCurrentYear
         ? "https://api.open-meteo.com/v1/forecast"
         : "https://archive-api.open-meteo.com/v1/archive";

     const variable = period === "day"
         ? "hourly=temperature_2m"
         : "daily=temperature_2m_mean";

     // Current year only uses dates up to today.
     // Today may contain forecast data.
     const endDate = isCurrentYear ? dateText : dates.end;

     const url = endpoint +
         "?latitude=" + place.latitude +
         "&longitude=" + place.longitude +
         "&start_date=" + dates.start +
         "&end_date=" + endDate +
         "&" + variable +
         "&timezone=auto";

     const response = await fetch(url);

     if (!response.ok) {
         throw new Error("Weather request failed for " + year);
     }

     const data = await response.json();

     if (period === "day") {
         const values = data.hourly?.temperature_2m;

         if (!values || values.length === 0) {
             throw new Error("No hourly data for " + year);
         }

         return values;
     }

     const values = data.daily?.temperature_2m_mean;

     if (!values || values.length === 0) {
         throw new Error("No daily data for " + year);
     }

     return values;
 }

 // Used to draw a separate temperature line for each year
 function displayHistoryChart(datasets, period) {
    const existingChart = Chart.getChart(historyCanvas);

    if (existingChart) {
        existingChart.destroy();
    }

    historyChart = null;

     let labels;

     if (period === "day") {
         labels = Array.from(
             { length: 24 },
             (_, i) => `${String(i).padStart(2, "0")}:00`
         );
     } else if (period === "week") {
         labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
     } else {
         labels = Array.from(
             { length: 31 },
             (_, i) => String(i + 1)
         );
     }

     historyChart = new Chart(historyCanvas, {
         type: "line",

         data: {
             labels: labels,
             datasets: datasets
         },

         options: {
             responsive: true,
             interaction: {
                 mode: "index",
                 intersect: false
             },
             scales: {
                 x: {
                     title: {
                         display: true,
                         text: period === "day"
                             ? "Hour"
                             : period === "week"
                                 ? "Day of Week"
                                 : "Day of Month"
                     }
                 },
                 y: {
                     title: {
                         display: true,
                         text: "Temperature (\u00B0C)"
                     }
                 }
             }
         }
     });
 }

 // Used to compare the selected historical years
 async function compareWeather() {
     if (weatherResult.hidden ||
         locationText.textContent.trim() === "") {

         historyStatus.textContent = "Search for a city first.";
         historyResult.hidden = true;
         return;
     }

     const cityName = locationText.textContent.split(",")[0].trim();
     const yearsAgo = Number(historyYear.value);
     const period = historyPeriod.value;

     historyStatus.textContent = "Loading historical temperatures...";
     historyResult.hidden = true;
     compareButton.disabled = true;

     try {
         // Step 1: Find the city coordinates
         const locationUrl =
             "https://geocoding-api.open-meteo.com/v1/search?name=" +
             encodeURIComponent(cityName) +
             "&count=1&language=en&format=json";

         const locationResponse = await fetch(locationUrl);

         if (!locationResponse.ok) {
             throw new Error("City lookup failed.");
         }

         const locationData = await locationResponse.json();
         const place = locationData.results?.[0];

         if (!place) {
             throw new Error("City not found.");
         }

         // Step 2: Get the city's current local date
         const currentUrl =
             "https://api.open-meteo.com/v1/forecast?latitude=" +
             place.latitude +
             "&longitude=" + place.longitude +
             "&current=temperature_2m&timezone=auto";

         const currentResponse = await fetch(currentUrl);

         if (!currentResponse.ok) {
             throw new Error("Current weather lookup failed.");
         }

         const currentData = await currentResponse.json();
         const dateText = currentData.current?.time?.slice(0, 10);

         if (!dateText) {
             throw new Error("Current date is unavailable.");
         }

         const currentYear = Number(dateText.slice(0, 4));
         const datasets = [];

         // Step 3: Load each year's temperature data
         for (let i = 0; i <= yearsAgo; i++) {
             const year = currentYear - i;

             const temperatures = await getYearTemperatures(
                 place,
                 year,
                 currentYear,
                 dateText,
                 period
             );

             datasets.push({
                 label: String(year),
                 data: temperatures,
                 borderColor: yearColors[i],
                 backgroundColor: yearColors[i],
                 spanGaps: false
             });
         }

         // Step 4: Display all years in the same line chart
         historyResult.hidden = false;
         displayHistoryChart(datasets, period);
         document.querySelector("#chartStatusMessage").textContent =
         "Showing historical temperature comparison.";

         historyDates.textContent =
             `${place.name}: ${period} comparison (${currentYear - yearsAgo} - ${currentYear})`;

         historyStatus.textContent = "Historical weather loaded.";

     } catch (error) {
         historyStatus.textContent = error.message;
         console.error(error);

     } finally {
         compareButton.disabled = false;
     }
 }

 compareButton.addEventListener("click", compareWeather);

 // Clear old comparison results when a new city is searched
 document.querySelector("#weather-form").addEventListener("submit", () => {
     historyResult.hidden = true;
     historyStatus.textContent = "Select a period to compare weather.";
 });
