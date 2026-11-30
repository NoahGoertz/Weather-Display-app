
//key namespace
const KEY = "favoriteCitysKey";

//html elements
const saveCityBtn = document.querySelector("#saveCity");
const deleteCityBtn = document.querySelector("#deleteCity");
const favList = document.querySelector("#favList");
const weatherForm = document.querySelector("#weather-form");
const searchBar = document.querySelector("#city");
const locationText = document.querySelector("#location");
const statusMessage = document.querySelector("#statusMessage");


//Get the inputed city
function getCity(){
    if(!locationText.textContent.trim()) return "";

    //get just the city name from the location e.g. ["Kelowna", "Canada"]
    return locationText.textContent.split(",")[0].trim();
}

//save fav list to localstorage
function saveFavs(favs){
    localStorage.setItem(KEY, JSON.stringify(favs));
}

//get fav list from localstorage
function getFavs(){
    return JSON.parse(localStorage.getItem(KEY)) || [];
}

//event listener for save btn to save the current city to the favs list
saveCityBtn.addEventListener("click", () => {
    const city = getCity();

    //handle empty search bar 
    if(!city){
        statusMessage.textContent = "Enter a city to save it favorites";
        return;
    }

    const favs = getFavs();

    //handle city already saved
    if(favs.includes(city)){
        statusMessage.textContent = `${city} is already saved to favorites.`;
        return;
    }

    //add city to list
    favs.push(city);
    //save list to localstorage
    saveFavs(favs);
    //rerender on change
    renderFavList();
    statusMessage.textContent = `${city} added to favorites.`;
});


//event listener for delete btn to remove the selected city from the list
deleteCityBtn.addEventListener("click", () => {
    const city = getCity();

    //handle no selected city
    if(!city){
        statusMessage.textContent = "Select a city to remove it from the list";
        return;
    }

    const favs = getFavs();

    //remove make a new list without the deleted city
    const newList = favs.filter(savedCity => savedCity !== city);
    //save new list to localstorage
    saveFavs(newList);
    //rerender on change
    renderFavList();
    statusMessage.textContent = `${city} removed from favorites.`;

});

//render the list of buttons
function renderFavList(){
    const favs = getFavs();
    //reset lsit to prevent duplicates
    favList.innerHTML = "";

    //create the list element and the cities in the list as buttons
    favs.forEach(city => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = city;
        
        // put the city in the search bar and submit when the city is clicked
        btn.addEventListener("click", () => {
            searchBar.value = city;
            weatherForm.requestSubmit();
        });

        //add the btn to the list item
        li.appendChild(btn);
        //add list item to list
        favList.appendChild(li);
    });
}

//render the list on page load
renderFavList();