// Workshop 4 - Allen Coral Atlas
// Author: Ernie Tham

// Description:
// Researchers have limited funds and often have to carefully consider which research station they should conduct their fieldwork in. In this scenario, researchers are interested in corals as a benthic substrate that's within snorkelling distance from shore. Hypothetically you're given $2000.

// Data set information: Allen Coral Atlas (2018- 2021)
// A high resolution satellite-derived map of the world's shallow coral reefs.
// Bands: Geomorphic = classification of reef zonation based on structure and physical characteristics, benthic = classification of dominant bottom composition, reef mask = TRUE/FALSE prediction of reef or not reef
// Resolution = 5m pixel

// Global variables
Map.setOptions('HYBRID') // Base map layer settings
var Atlas = ee.Image("ACA/reef_habitat/v2_0") // Importing dataset
var Distance = 800 // Maximum snorkel distance away from the station.


// Research station locations

var Daydream = 
    /* color: #16ff00 */
    /* shown: false */
    ee.Feature(
        ee.Geometry.Point([148.81416782556582, -20.25310198834379]),
        {
          "Station": "DaydreamIsland",
          "system:index": "0"
        }),
    Orpheus = 
    /* color: #00ffff */
    /* shown: false */
    ee.Feature(
        ee.Geometry.Point([146.50024877508176, -18.634202574483936]),
        {
          "Station": "OrpheusIsland",
          "system:index": "0"
        }),
    HIMB = 
    /* color: #0049ff */
    /* shown: false */
    ee.Feature(
        ee.Geometry.Point([-157.78805286874692, 21.432497379809885]),
        {
          "Station": "Hawaii",
          "system:index": "0"
        }),
    STRI = 
    /* color: #7400ff */
    /* shown: false */
    ee.Feature(
        ee.Geometry.Point([-79.83669625591334, 9.164795877641719]),
        {
          "Station": "BarroColoradoIsland",
          "system:index": "0"
        }),
    Gump = 
    /* color: #ff00fd */
    /* shown: false */
    ee.Feature(
        ee.Geometry.Point([-149.8262558148458, -17.490533007792845]),
        {
          "Station": "MooreaIsland",
          "system:index": "0"
        }),
    PICRC = /* color: #ffffff */ee.Feature(
        ee.Geometry.Point([134.466669496517, 7.338642838325349]),
        {
          "Station": "KororIsland",
          "system:index": "0"
        }),
    Heron = 
    /* color: #ff0000 */
    /* shown: false */
    ee.Feature(
        ee.Geometry.Point([151.91261321764247, -23.4419510933814]),
        {
          "Station": "HeronIsland",
          "system:index": "0"
        }),
    Hamilton = 
    /* color: #ff9f00 */
    /* shown: false */
    ee.Feature(
        ee.Geometry.Point([148.95670218947723, -20.34639841907724]),
        {
          "Station": "HamiltonIsland",
          "system:index": "0"
        }),
    Lizard = 
    /* color: #fffd00 */
    /* shown: false */
    ee.Feature(
        ee.Geometry.Point([145.44673290206543, -14.668155201877259]),
        {
          "Station": "LizardIsland",
          "system:index": "0"
        }),
    SJINML = /* color: #d63000 */ee.Feature(
        ee.Geometry.Point([103.85042348762049, 1.2171620908250644]),
        {
          "Station": "StJohnIsland",
          "system:index": "0"
        });
        
        
// Vector operations
var field_stations =ee.FeatureCollection([
  Heron,
  Hamilton,
  Lizard,
  Daydream,
  Orpheus,
  HIMB,
  STRI,
  Gump,
  PICRC,
  SJINML
]); // Building a feature collection
print(field_stations)


// ACA operations
print(Atlas) // 3 bands of data
Map.addLayer (Atlas, null, "Allen Coral Atlas", false) // Black areas = reef

var benthic = Atlas.select('benthic') // Using select to form a new variable containing a single band
// print(benthic)
// Pixel value 15 is coral. Obtained from class table: benthic when looking at band descriptions.

Map.addLayer(field_stations, {color:'orange'}, "Research Stations", false)

var coral = benthic.eq(15).selfMask()
Map.addLayer(coral, {  min: 1, max: 1, palette: ['cyan']}, "Coral/Algae Area", false, 0.8)

// Creating a loop function
var makeBuffer = function(feature) {
  var buffered = feature.buffer(800)
  return buffered;
}

// use .map to work one station at a time
var bufferedStations = field_stations.map(makeBuffer)
print (bufferedStations, 'buffered')
Map.addLayer(bufferedStations, {color: 'orange'}, 'buffered', false, 0.4)

// Computing coral area within buffer
var coral_area = coral // binary 1 == coral
  .multiply (ee.Image.pixelArea())
  .reduceRegions({
  reducer: ee.Reducer.sum(),
  collection: bufferedStations,
  scale: 5
  })


print(coral_area, 'coral area')
Map.addLayer(coral_area, {color: 'red'}, 'coral area within buffer')

//Sorting research stations by coral area
var sorted_area = coral_area.sort('sum', false)

print(sorted_area, 'Stations ranked by coral area')


// Exports
//Export.table.toDrive({
//  collection: coral_area,
//  description: 'exportToDrive',
//  folder: 'MB5370_EarthEngine',
// fileNamePrefix: 'research_stations',
//  fileFormat:'CSV'
//})

var exportImage = coral.clip(bufferedStations)
Map.addLayer(exportImage, {min: 1, max: 1, palette: ['cyan']}, "Coral Area Within Snorkelling Distance of Research Station")

//Export.image.toDrive({
//  image: exportImage, //FYI - type: Image
//  description: 'exportImageToDrive',
//  fileNamePrefix: 'aca_orpheus',
//  fileFormat:'GeoTIFF',
//  scale:5
//})

//Exported files failed due to insufficient storage in google drive. No files in the drive and no limit, storage subscription might have expired. Hence, attempting to download table as CSV.
sorted_area.evaluate(function(collection) {
  var features = collection.features;

  var csv = 'Station,Coral Area (m2)\n';

  features.forEach(function(feature) {
    csv += feature.properties.Station + ',' +
           feature.properties.sum + '\n';
  });

  print('Copy this into a CSV file:', csv);
});