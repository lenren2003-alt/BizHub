export const AREAS = [
    "Al Khuwair", "Al Ghubra", "Al Mawaleh", "Al Amerat", "Azaiba", "Bawshar",
    "Qurum", "Ruwi", "Muttrah", "Seeb", "Sohar", "Salalah", "Nizwa", "Sur",
];

export const CATEGORIES = ["Laundry", "Car Wash", "Coffee Shop", "Home Cleaning", "Other"];

// approximate centre of each area, used to show "1.4 KM away" and the distance filter
export const AREA_COORDS = {
    "Al Khuwair": [23.5880, 58.4093], "Al Ghubra": [23.5937, 58.3870], "Al Mawaleh": [23.5960, 58.2530],
    "Al Amerat": [23.5230, 58.4950], "Azaiba": [23.5900, 58.3700], "Bawshar": [23.5650, 58.3990],
    "Qurum": [23.6100, 58.4800], "Ruwi": [23.5900, 58.5450], "Muttrah": [23.6150, 58.5650],
    "Seeb": [23.6700, 58.1900], "Sohar": [24.3470, 56.7090], "Salalah": [17.0150, 54.0920],
    "Nizwa": [22.9330, 57.5330], "Sur": [22.5660, 59.5290],
};

// straight-line distance between two areas in km (haversine)
export const distanceKm = (a, b) => {
    const p = AREA_COORDS[a], q = AREA_COORDS[b];
    if (!p || !q) return null;
    const rad = (d) => d * Math.PI / 180;
    const dLat = rad(q[0] - p[0]), dLon = rad(q[1] - p[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(p[0])) * Math.cos(rad(q[0])) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
};

// categories booked for a time slot (the rest are delivered right away)
export const SCHEDULED = ["Laundry", "Car Wash", "Home Cleaning"];
// time slots shown on the booking page; hour = 24h start time saved with the booking
export const TIME_SLOTS = {
    "Laundry": [
        { label: "8 to 10 AM", hour: 8 }, { label: "1 to 2 PM", hour: 13 },
        { label: "4 to 6 PM", hour: 16 }, { label: "7 to 9 PM", hour: 19 },
    ],
    "default": [
        { label: "8:00 AM", hour: 8 }, { label: "10:00 AM", hour: 10 }, { label: "12:00 PM", hour: 12 },
        { label: "4:00 PM", hour: 16 }, { label: "6:00 PM", hour: 18 }, { label: "8:00 PM", hour: 20 },
    ],
};

// the second chip on a business page, by category
export const SPEED_NOTE = {
    "Coffee Shop": "Delivery in 30 to 40 minutes",
    "Laundry": "Ready in 24 to 48 hours",
    "Car Wash": "We come to your car",
    "Home Cleaning": "Cleaners come to your home",
};
