# RideTrace

**A Modular IoT Telemetry, Safety and Emission Pre-Check Platform for Motorcycles**

RideTrace is a low-cost, modular, phone-independent motorcycle safety and diagnostics platform developed for the **CO3060 Computer Systems Design Project (Team 14)** at the Department of Computer Engineering, University of Peradeniya.

# RideTrace

**A Modular IoT Telemetry, Safety, and Emission Pre-Check Platform for Motorcycles**

RideTrace is a low-cost, modular, phone-independent motorcycle telemetry and safety platform developed for the **CO3060 Computer Systems Design Project (Team 14)** at the **Department of Computer Engineering, University of Peradeniya**.

Built around an **ESP32 DevKit V1** base controller with an isolated auxiliary power system, onboard sensors, and cellular connectivity, RideTrace continuously logs riding telemetry, detects risky maneuvers and potential crash events on-device, and dispatches cloud alerts to designated guardians without relying on the rider's smartphone. A keyed, swappable **plug-and-play UART expansion port** allows the rider to switch between a **Handlebar Display Node** during normal riding and a **CO Emission Pre-Check Unit** before official emission testing, paired with a role-based mobile application and an administrative provisioning portal.

---

## Key Features

* **Phone-Independent Telemetry & Guardian Alerts:** Streams GNSS location, vehicle speed, lean/acceleration dynamics, and engine thermal status to the cloud over cellular connectivity, triggering automated crash and anomaly alerts without requiring a paired phone.
* **On-Device Risk & Crash Detection:** Uses a 6-axis IMU (`LSM6DS3`), opto-isolated wheel/engine speed pulses (`PC817`), and GNSS kinematics to identify sudden impacts, abnormal tilt angles, and harsh riding behavior locally on the ESP32.
* **Isolated Power & Charge Management:** Draws charging power from the motorcycle's switched 12V rail into an isolated auxiliary battery pack via a dedicated BMS/charge stage and DC-DC buck regulation, preventing starter-cranking voltage sags from resetting the telemetry electronics.
* **Swappable Plug-and-Play Expansion Port:** Uses a keyed 4-pin weatherproof connector (`UART2`) so the rider can run the **Handlebar Display Node** during everyday rides or swap in the **CO Emission Pre-Check Module** (`ZE07-CO`) to evaluate warm-up state and carbon monoxide trends prior to emission testing.
* **Role-Based Mobile App & Provisioning Portal:** Provides live tracking, trip history, alert management, and emission pre-check readouts for riders and guardians, alongside device registration and fleet provisioning for administrators.

---

## System Architecture

```mermaid
flowchart LR
    subgraph BikePower["Power & Charge Management Unit"]
        MOTO12V["Motorcycle 12V Rail"] --> FUSE["Inline Fuse + Isolation"]
        FUSE --> CHG["Charge Controller / BMS"]
        CHG --> AUXBAT["Isolated Telemetry Battery"]
        AUXBAT --> BUCK["Buck Converter (Regulated 5V / 3.3V + GND)"]
    end

    subgraph MainUnit["Under-Seat Main Unit (ESP32 DevKit V1)"]
        ESP32["ESP32 DevKit V1"]
        IMU["LSM6DS3 IMU"]
        GPS["u-blox NEO-M8N GPS"]
        HALL["12V Hall Speed Sensor (PC817 Opto)"]
        NTC["NTC Engine Temp Thermistor"]
        SIM["SIM / Cellular Module"]
        PORT["Swappable Keyed Port"]

        ESP32 <-- "I2C (GPIO 21 SDA, GPIO 22 SCL)" --> IMU
        ESP32 <-- "I2C / DDC (Shared SDA/SCL, 3.3V)" --> GPS
        ESP32 -- "Isolated Digital Pulse (GPIO 27)" --> HALL
        ESP32 -- "Analog ADC1 + 100nF (GPIO 34)" --> NTC
        ESP32 <-- "UART1 (TX/RX)" --> SIM
        ESP32 <-- "UART2 (GPIO 17 TX / GPIO 16 RX)" --> PORT
    end

    subgraph Swappable["Swappable Expansion Plug (One at a Time)"]
        DISP["Handlebar Display Node (Arduino Nano + OLED)"]
        CO["CO Emission Pre-Check Unit (ZE07-CO UART)"]
    end

    BUCK -- "Regulated Power + Common GND" --> ESP32
    BUCK -- "Regulated Power + Common GND" --> SIM
    BUCK -- "Regulated Power + Common GND" --> PORT
    PORT <-- "UART (Plugged In for Riding)" --> DISP
    PORT <-- "UART (Swapped In for CO Check)" --> CO

---

## Team (Group 14)

| E-Number | Name | Email |
| :--- | :--- | :--- |
| E/22/054 | Danuja Chandrasena | e22054@eng.pdn.ac.lk |
| E/22/205 | Ashen Kumarasinghe | e22205@eng.pdn.ac.lk |
| E/22/378 | Kavindu Sooriyabandara | e22378@eng.pdn.ac.lk |
| E/22/179 | Janith Kahagalla | e22179@eng.pdn.ac.lk |

---

## Links

- [Project Webpage](https://cepdnaclk.github.io/e22-3yp-RideTrace/)
- [Department of Computer Engineering, University of Peradeniya](http://www.ce.pdn.ac.lk/)
