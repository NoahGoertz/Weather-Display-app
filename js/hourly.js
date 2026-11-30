
 // Past 24 Hours Temperature Chart
 // Uses the same Chart.js library as the existing weather graph.

 // HTML elements
 const showHourlyBtn = document.querySelector("#showHourly");
 const hourlyStatus = document.querySelector("#chartStatusMessage");
 const hourlyGraph = document.querySelector("#graph");
 const locationText = document.querySelector("#location");

 let hourlyChart = null;


 // Used to get the city currently displayed on the page
 function getCity() {
     return locationText.textContent.split(",")[0].trim();
 }

//Clear any chart currently using the shared canvas
function clearHourlyChart() {
    const existingChart = Chart.getChart(hourlyGraph);

    if (existingChart) {
        existingChart.destroy();
    }

    hourlyChart = null;
}

 // Used to get and display hourly temperature data
 async function updateHourlyGraph(city) {
     hourlyStatus.textContent = "Loading hourly weather...";
     showHourlyBtn.disabled = true;

     try {
         // find the city coordinates
         const locationUrl =
             "https://geocoding-api.open-meteo.com/v1/search?name=" +
             encodeURIComponent(city) +
             "&count=1&language=en&format=json";

         const locationResponse = await fetch(locationUrl);

         if (!locationResponse.ok) {
             throw new Error("City lookup failed.");
         }

         const locationData = await locationResponse.json();

         if (!locationData.results || locationData.results.length === 0) {
             throw new Error("City not found.");
         }

         const place = locationData.results[0];

         // get the past 24 hours of temperature data
         // this is a new API that supports historical data, allowing you to specify dates, 
         // coordinates, and weather variables
         const weatherUrl =
             "https://api.open-meteo.com/v1/forecast?latitude=" +
             place.latitude +
             "&longitude=" + place.longitude +
             "&hourly=temperature_2m" +
             "&past_hours=24&forecast_hours=0" +
             "&timezone=auto";

         const weatherResponse = await fetch(weatherUrl);

         if (!weatherResponse.ok) {
             throw new Error("Hourly weather lookup failed.");
         }

         const weatherData = await weatherResponse.json();

         const times = weatherData.hourly?.time;
         const temperatures = weatherData.hourly?.temperature_2m;

         if (!times || !temperatures || times.length === 0) {
             throw new Error("Hourly weather data is unavailable.");
         }

         // Step 3: Prepare the labels for Chart.js
         const labels = times.map(time => time.replace("T", " "));

         // Step 4: Remove the old chart before creating a new one
         clearHourlyChart();

         // Step 5: Display the hourly temperature graph
         hourlyChart = new Chart(hourlyGraph, {
             type: "line",
             data: {
                 labels: labels,
                 datasets: [{
                     label: `${place.name} - Hourly Temperature`,
                     data: temperatures,
                     borderColor: "green",
                     backgroundColor: "green",
                 }]
             },
             options: {
                 responsive: true,
                 scales: {
                     x: {
                         title: {
                             display: true,
                             text: "Date and Time"
                         }
                     },
                     y: {
                         title: {
                             display: true,
                             text: "Temperature (°C)"
                         }
                     }
                 }
             }
         });

         hourlyStatus.textContent = "Showing past 24 hours of temperature.";

     } catch (error) {
         hourlyStatus.textContent = error.message;
         console.error(error);
     } finally {
         showHourlyBtn.disabled = false;
     }
 }

// Modified: Always display the 24-hour graph when clicked
showHourlyBtn.addEventListener("click", async () => {
    const city = getCity();

    if (city === "") {
        hourlyStatus.textContent = "Search for a city first.";
        return;
    }

    await updateHourlyGraph(city);
});
