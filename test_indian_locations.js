/**
 * Test trip planning with Indian locations
 * Tests geocoding and routing for Delhi NCR locations
 * 
 * Usage:
 *   1. Copy .env.example to .env in the project root
 *   2. Add your ORS_API_KEY to .env
 *   3. Run: node test_indian_locations.js
 */

// Load environment variables (requires dotenv package)
// If running without dotenv, set ORS_KEY directly or pass as environment variable
const ORS_KEY = process.env.ORS_API_KEY || "";
const ORS_BASE = "https://api.openrouteservice.org";

if (!ORS_KEY) {
  console.error("❌ ERROR: ORS_API_KEY not found!");
  console.error("   Please set ORS_API_KEY environment variable or add it to .env file");
  console.error("   Example: ORS_API_KEY=your-key-here node test_indian_locations.js");
  process.exit(1);
}

async function geocode(query) {
  console.log(`\n🔍 Geocoding: "${query}"`);
  
  // Try ORS geocoding first
  try {
    const res = await fetch(
      `${ORS_BASE}/geocode/search?api_key=${ORS_KEY}&text=${encodeURIComponent(query)}&size=1`,
      { headers: { Accept: "application/json" } }
    );
    
    if (res.ok) {
      const data = await res.json();
      const features = data?.features ?? [];
      if (features.length > 0) {
        const [lng, lat] = features[0].geometry.coordinates;
        const label = features[0].properties?.label ?? query;
        console.log(`   ✅ ORS: ${label}`);
        console.log(`   📍 Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        return { label: query, display: label, lat, lon: lng };
      }
    }
  } catch (e) {
    console.log(`   ⚠️  ORS failed: ${e.message}`);
  }

  // Fallback: Nominatim
  console.log(`   🔄 Trying Nominatim fallback...`);
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  
  if (!res.ok) throw new Error(`Geocoding failed for "${query}"`);
  
  const data = await res.json();
  if (!data.length) throw new Error(`No results for "${query}"`);
  
  const r = data[0];
  console.log(`   ✅ Nominatim: ${r.display_name}`);
  console.log(`   📍 Coordinates: ${r.lat}, ${r.lon}`);
  
  return {
    label: query,
    display: r.display_name,
    lat: parseFloat(r.lat),
    lon: parseFloat(r.lon),
  };
}

async function routeBetween(points) {
  console.log(`\n🗺️  Calculating route between ${points.length} points...`);
  
  // Try ORS directions (driving-hgv profile)
  try {
    const coordinates = points.map((p) => [p.lon, p.lat]);
    const res = await fetch(`${ORS_BASE}/v2/directions/driving-hgv/geojson`, {
      method: "POST",
      headers: {
        "Authorization": ORS_KEY,
        "Content-Type": "application/json",
        "Accept": "application/json, application/geo+json",
      },
      body: JSON.stringify({ coordinates, instructions: false }),
    });
    
    if (res.ok) {
      const data = await res.json();
      const feature = data.features?.[0];
      if (feature) {
        const props = feature.properties;
        const summary = props.summary;
        const distanceMiles = summary.distance * 0.000621371;
        const durationHours = summary.duration / 3600;
        
        console.log(`   ✅ ORS Route calculated`);
        console.log(`   📏 Distance: ${distanceMiles.toFixed(1)} miles (${summary.distance.toFixed(0)} meters)`);
        console.log(`   ⏱️  Duration: ${durationHours.toFixed(1)} hours`);
        
        return {
          distanceMiles,
          durationHours,
          provider: 'ORS'
        };
      }
    }
  } catch (e) {
    console.log(`   ⚠️  ORS routing failed: ${e.message}`);
  }

  // Fallback: OSRM
  console.log(`   🔄 Trying OSRM fallback...`);
  const coords = points.map((p) => `${p.lon},${p.lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  
  if (!res.ok) throw new Error("Routing failed");
  
  const data = await res.json();
  if (!data.routes?.length) throw new Error("No route found");
  
  const r = data.routes[0];
  const distanceMiles = r.distance / 1609.344;
  const durationHours = r.duration / 3600;
  
  console.log(`   ✅ OSRM Route calculated`);
  console.log(`   📏 Distance: ${distanceMiles.toFixed(1)} miles (${r.distance.toFixed(0)} meters)`);
  console.log(`   ⏱️  Duration: ${durationHours.toFixed(1)} hours`);
  
  return {
    distanceMiles,
    durationHours,
    provider: 'OSRM'
  };
}

async function testTrip(current, pickup, dropoff) {
  console.log("\n" + "=".repeat(80));
  console.log(`🚚 TESTING TRIP: ${current} → ${pickup} → ${dropoff}`);
  console.log("=".repeat(80));
  
  try {
    // Geocode all locations
    const [c, p, d] = await Promise.all([
      geocode(current),
      geocode(pickup),
      geocode(dropoff),
    ]);
    
    // Calculate route
    const route = await routeBetween([
      { lat: c.lat, lon: c.lon },
      { lat: p.lat, lon: p.lon },
      { lat: d.lat, lon: d.lon },
    ]);
    
    console.log("\n✅ TRIP PLANNING SUCCESSFUL");
    console.log(`   Provider: ${route.provider}`);
    console.log(`   Total Distance: ${route.distanceMiles.toFixed(1)} miles`);
    console.log(`   Total Duration: ${route.durationHours.toFixed(1)} hours`);
    console.log(`   Average Speed: ${(route.distanceMiles / route.durationHours).toFixed(1)} mph`);
    
    return { success: true, route };
  } catch (error) {
    console.error("\n❌ TRIP PLANNING FAILED");
    console.error(`   Error: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// Run tests
async function runAllTests() {
  console.log("\n🧪 STARTING TRIP PLANNING TESTS WITH INDIAN LOCATIONS\n");
  
  const tests = [
    // Delhi NCR locations
    {
      name: "Delhi Local Trip",
      current: "Vasant Vihar, Delhi",
      pickup: "Janakpuri, Delhi",
      dropoff: "Connaught Place, Delhi"
    },
    {
      name: "Delhi to Noida",
      current: "Vasant Vihar, Delhi",
      pickup: "Janakpuri, Delhi",
      dropoff: "Sector 18, Noida"
    },
    {
      name: "Delhi to Gurgaon",
      current: "Connaught Place, Delhi",
      pickup: "Dwarka, Delhi",
      dropoff: "Cyber City, Gurgaon"
    },
    {
      name: "Long Distance - Delhi to Jaipur",
      current: "Vasant Vihar, Delhi",
      pickup: "Janakpuri, Delhi",
      dropoff: "Jaipur, Rajasthan"
    },
    {
      name: "Long Distance - Delhi to Agra",
      current: "Connaught Place, Delhi",
      pickup: "Vasant Vihar, Delhi",
      dropoff: "Agra, Uttar Pradesh"
    }
  ];
  
  const results = [];
  
  for (const test of tests) {
    const result = await testTrip(test.current, test.pickup, test.dropoff);
    results.push({ ...test, ...result });
    
    // Wait 1 second between requests to respect API rate limits
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // Summary
  console.log("\n" + "=".repeat(80));
  console.log("📊 TEST SUMMARY");
  console.log("=".repeat(80));
  
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  console.log(`\n✅ Successful: ${successful}/${results.length}`);
  console.log(`❌ Failed: ${failed}/${results.length}`);
  
  if (failed > 0) {
    console.log("\n❌ Failed Tests:");
    results.filter(r => !r.success).forEach(r => {
      console.log(`   - ${r.name}: ${r.error}`);
    });
  }
  
  console.log("\n✅ Successful Tests:");
  results.filter(r => r.success).forEach(r => {
    console.log(`   - ${r.name}: ${r.route.distanceMiles.toFixed(1)} mi, ${r.route.durationHours.toFixed(1)} hrs`);
  });
  
  console.log("\n🎉 Testing complete!\n");
}

// Run the tests
runAllTests().catch(console.error);
