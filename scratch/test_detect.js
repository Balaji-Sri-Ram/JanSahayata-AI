// test_detect.js
const { detectComplaintTerritory, INDIAN_STATES } = require('./client/src/pages/admin/indiaGeoData');

const sampleComplaint = {
  address: "Chiheru Khusropur Link Road, Phagwara, Punjab, 144411",
  landmark: "Near Chiheru Khusropur Link Road",
  latitude: 31.2515,
  longitude: 75.7047
};

console.log("Current detection result:", detectComplaintTerritory(sampleComplaint));
