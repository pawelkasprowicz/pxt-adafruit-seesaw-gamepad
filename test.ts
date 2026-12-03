let pad = SeesawGamepadNumber.One

let buttons = [
    SeesawGamepadButton.A,
    SeesawGamepadButton.B,
    SeesawGamepadButton.X,
    SeesawGamepadButton.Y,
    SeesawGamepadButton.Select,
    SeesawGamepadButton.Start
]

let names = ["A", "B", "X", "Y", "SELECT", "START"]

let lastX = 999
let lastY = 999

serial.redirectToUSB()
led.enable(false)

basic.pause(1000)

serial.writeLine("==========================")
serial.writeLine("ADAFRUIT SEESAW GAMEPAD")
serial.writeLine("LIBRARY TEST v0.1.0")
serial.writeLine("==========================")

serial.writeLine("NIE RUSZAJ JOYSTICKIEM")

seesawGamepad.initialize(
    pad,
    SeesawGamepadAddress.Address80
)

if (seesawGamepad.isInitialized(pad)) {

    serial.writeLine("INIT OK")

} else {

    serial.writeLine("INIT ERROR")
}

serial.writeLine(
    "ADRES I2C: " +
    seesawGamepad.getAddress(pad)
)

serial.writeLine(
    "CENTER X: " +
    seesawGamepad.getCenter(
        pad,
        SeesawGamepadAxis.X
    )
)

serial.writeLine(
    "CENTER Y: " +
    seesawGamepad.getCenter(
        pad,
        SeesawGamepadAxis.Y
    )
)

seesawGamepad.setDeadZone(pad, 5)
seesawGamepad.setHoldTime(pad, 1000)

seesawGamepad.setMotorMode(
    pad,
    SeesawGamepadMode.Dynamic
)

function registerButton(
    button: SeesawGamepadButton,
    name: string
) {

    seesawGamepad.onButton(
        pad,
        button,
        SeesawGamepadEvent.Pressed,
        function () {

            serial.writeLine(
                name + ": NACISNIETO"
            )
        }
    )

    seesawGamepad.onButton(
        pad,
        button,
        SeesawGamepadEvent.Held,
        function () {

            serial.writeLine(
                name + ": PRZYTRZYMANO"
            )
        }
    )

    seesawGamepad.onButton(
        pad,
        button,
        SeesawGamepadEvent.Released,
        function () {

            serial.writeLine(
                name + ": ZWOLNIONO | " +
                seesawGamepad.buttonDuration(
                    pad,
                    button
                ) + " ms"
            )
        }
    )
}

for (let i = 0; i < 6; i++) {

    registerButton(
        buttons[i],
        names[i]
    )
}

// Ponowna kalibracja przyciskiem A micro:bit
input.onButtonPressed(Button.A, function () {

    serial.writeLine("KALIBRACJA")
    serial.writeLine("NIE RUSZAJ JOYSTICKIEM")

    if (seesawGamepad.calibrate(pad)) {

        serial.writeLine("KALIBRACJA OK")

    } else {

        serial.writeLine("KALIBRACJA ERROR")
    }

    serial.writeLine(
        "CENTER X: " +
        seesawGamepad.getCenter(
            pad,
            SeesawGamepadAxis.X
        )
    )

    serial.writeLine(
        "CENTER Y: " +
        seesawGamepad.getCenter(
            pad,
            SeesawGamepadAxis.Y
        )
    )
})

// Zmiana trybu silnikow przyciskiem B micro:bit
let dynamicMode = true

input.onButtonPressed(Button.B, function () {

    dynamicMode = !dynamicMode

    if (dynamicMode) {

        seesawGamepad.setMotorMode(
            pad,
            SeesawGamepadMode.Dynamic
        )

        serial.writeLine("TRYB: DYNAMICZNY")

    } else {

        seesawGamepad.setMotorMode(
            pad,
            SeesawGamepadMode.Smooth
        )

        serial.writeLine("TRYB: LAGODNY")
    }

    lastX = 999
    lastY = 999
})

serial.writeLine("TRYB: DYNAMICZNY")
serial.writeLine("TEST GOTOWY")
serial.writeLine("--------------------------")

basic.forever(function () {

    if (seesawGamepad.isInitialized(pad)) {

        let x = seesawGamepad.joystickRaw(
            pad,
            SeesawGamepadAxis.X
        )

        let y = seesawGamepad.joystickRaw(
            pad,
            SeesawGamepadAxis.Y
        )

        let xp = seesawGamepad.joystickPercent(
            pad,
            SeesawGamepadAxis.X
        )

        let yp = seesawGamepad.joystickPercent(
            pad,
            SeesawGamepadAxis.Y
        )

        let m1 = seesawGamepad.motorSpeed(
            pad,
            SeesawGamepadMotor.M1
        )

        let m2 = seesawGamepad.motorSpeed(
            pad,
            SeesawGamepadMotor.M2
        )

        if (xp != lastX || yp != lastY) {

            serial.writeLine(
                "X: " + x +
                " | Y: " + y +
                " | X%: " + xp +
                " | Y%: " + yp +
                " | M1: " + m1 +
                " | M2: " + m2
            )

            lastX = xp
            lastY = yp
        }
    }

    basic.pause(50)
})