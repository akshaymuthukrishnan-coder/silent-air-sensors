<div align="center">

# When Air Sensors Go Silent

**Detecting and correcting pollution-linked gaps in India's smart city air quality network**

[![Open the live demo](https://img.shields.io/badge/Open_the_live_demo-C2185B?style=for-the-badge)](https://akshaymuthukrishnan-coder.github.io/silent-air-sensors/app/)

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![LightGBM](https://img.shields.io/badge/LightGBM-model-2E7D32)
![JavaScript](https://img.shields.io/badge/JavaScript-F0C443)
![Status](https://img.shields.io/badge/status-under_development-orange)

<a href="https://akshaymuthukrishnan-coder.github.io/silent-air-sensors/app/"><img src="simulation.png" alt="Simulation of Delhi on 18 November 2024, as a heat map of stations by hour, where silent sensors are white holes" width="850"></a>

</div>

## The problem

Cities use the Air Quality Index to warn people about dangerous air. It averages whatever hours the sensors reported. But PM2.5 sensors are far more likely to stop reporting when pollution is extreme, so **the worst days can look cleaner than they were**.

| 8.6× | 6.5× | 247 stations | 23 cities |
| :---: | :---: | :---: | :---: |
| normal dropout rate when the rest of the city is above 600 µg/m³ | the same measure outside Delhi | government monitors | 2019 to 2026 |

## What you can do in the demo

- **Replay a real bad-air day.** Watch Delhi's stations go silent hour by hour.
- **Test the model yourself.** Hide real readings above a limit, let the model estimate them in your browser, then reveal the truth.
- **Explore the dashboard.** See each station's gaps, their likely causes and how far each daily average can be trusted.

<div align="center">
<img src="dashboard.png" alt="Dashboard showing that sensors go silent more often as pollution rises" width="850">
</div>

## How it works

```mermaid
flowchart LR
    A[Sensor records] --> B[Find each gap]
    B --> C[Explain the gap]
    C --> D[Estimate the missing hours]
    D --> E[Show a likely range and trust label]
```

If every sensor at a station stops, an outage is likely. If only the PM2.5 sensor stops, the model judges from the readings around the gap how likely it is that the reading passed the 999 µg/m³ limit.

## Results so far

Average error in the 24-hour PM2.5 average (µg/m³), on days from 2024 to 2026 that the model was not trained on:

| Method | Readings above 400 hidden | Readings above 600 hidden |
| --- | :---: | :---: |
| Ignore the gap | 33.6 | 46.6 |
| Draw a straight line | 22.0 | 30.7 |
| **Our model** | **8.3** | **13.1** |

Estimates above the real 999 limit cannot be fully checked, because the national data leaves those readings out. Delhi's pollution committee released its own readings for Diwali night 2026, and the few reported in the news are higher than our estimates. On Diwali nights, a few other monitors read lower than our estimates, and closer to the reported average. For ordinary gaps, a simple straight line does better than our model, most clearly on polluted days (error 2.0 against 4.9 at a limit of 400). All estimates are marked as estimates and do not replace the official AQI.

## Data sources

| Data | Source | Licence |
| --- | --- | --- |
| Sensor readings | Central Pollution Control Board, compiled in [india-cpcb-aqi](https://github.com/Vonter/india-cpcb-aqi) | ODbL 1.0 |
| Station locations | [India Air Quality Database, XKDR Forum](https://github.com/xKDR/Air-Quality-Database) | CC BY 4.0 |
| District lines | [DataMeet India community](https://github.com/datameet/maps) | CC BY 4.0 |
| US Embassy and citizen sensors | [OpenAQ](https://openaq.org) (AirNow and AirGradient) | See source |

---

<div align="center">Design of Smart Cities course project, Winter 2026-27</div>
