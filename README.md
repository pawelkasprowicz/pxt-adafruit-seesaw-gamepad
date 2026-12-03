# Adafruit Seesaw Gamepad STEMMA QT – micro:bit V2

MakeCode extension for Adafruit Mini I2C Gamepad STEMMA QT (5743).

![Adafruit Seesaw Gamepad](seesaw%20gamepad.jpg)

## Features

- Support for up to 4 gamepads
- Selectable I2C address
- Automatic joystick calibration
- Raw joystick values: 0–1023
- Joystick position: -100% to +100%
- Adjustable dead zone
- Six buttons: A, B, X, Y, SELECT, START
- Press, hold and release events
- Button press duration
- Automatic background scanning
- Differential motor control (M1 and M2)
- Smooth and dynamic motor modes
- English and Polish MakeCode blocks

## Wiring

| Gamepad | micro:bit V2 |
|---------|-------------|
| VIN | 3V |
| GND | GND |
| SDA | P20 |
| SCL | P19 |

## I2C addresses

| Address HEX | Address DEC |
|-------------|-------------|
| 0x50 | 80 (default) |
| 0x51 | 81 |
| 0x52 | 82 |
| 0x53 | 83 |

## Installation

1. Open Microsoft MakeCode for micro:bit.
2. Select Extensions.
3. Enter the repository URL:

https://github.com/pawelkasprowicz/pxt-adafruit-seesaw-gamepad

## Polska wersja

Biblioteka do obsługi gamepada Adafruit Seesaw STEMMA QT (5743)
za pomocą BBC micro:bit V2.

### Funkcje

- Obsługa do 4 gamepadów
- Wybór adresu I2C
- Automatyczna kalibracja joysticka
- Odczyt surowych wartości 0–1023
- Wychylenie joysticka od -100% do +100%
- Regulowana martwa strefa
- Obsługa sześciu przycisków
- Zdarzenia naciśnięcia, przytrzymania i zwolnienia
- Pomiar czasu naciśnięcia przycisku
- Automatyczny odczyt w tle
- Obliczanie prędkości silników M1 i M2
- Tryb łagodny i dynamiczny
- Polskie i angielskie bloki MakeCode

### Domyślne ustawienia

- Adres I2C: 0x50 (80)
- Martwa strefa: 5%
- Czas przytrzymania: 1000 ms
- Eliminacja drgań styków: 30 ms

## Test status

Tested with BBC micro:bit V2 and one Adafruit Seesaw Gamepad.

Multiple gamepad operation is implemented but has not yet
been hardware tested.

## Version

0.1.0

## License

MIT

## Author

Paweł Kasprowicz

## Supported targets

* for PXT/microbit

```package
pxt-adafruit-seesaw-gamepad=github:pawelkasprowicz/pxt-adafruit-seesaw-gamepad
```