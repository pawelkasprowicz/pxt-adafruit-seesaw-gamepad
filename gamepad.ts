enum SeesawGamepadNumber {
    //% block="1"
    One = 0,
    //% block="2"
    Two = 1,
    //% block="3"
    Three = 2,
    //% block="4"
    Four = 3
}

enum SeesawGamepadAddress {
    //% block="0x50 (80)"
    Address80 = 0x50,
    //% block="0x51 (81)"
    Address81 = 0x51,
    //% block="0x52 (82)"
    Address82 = 0x52,
    //% block="0x53 (83)"
    Address83 = 0x53
}

enum SeesawGamepadButton {
    //% block="A"
    A = 0,
    //% block="B"
    B = 1,
    //% block="X"
    X = 2,
    //% block="Y"
    Y = 3,
    //% block="SELECT"
    Select = 4,
    //% block="START"
    Start = 5
}

enum SeesawGamepadEvent {
    //% block="pressed"
    //% block.loc.pl="nacisnieto"
    Pressed = 1,

    //% block="held"
    //% block.loc.pl="przytrzymano"
    Held = 2,

    //% block="released"
    //% block.loc.pl="zwolniono"
    Released = 3
}

enum SeesawGamepadAxis {
    //% block="X"
    X = 0,
    //% block="Y"
    Y = 1
}

enum SeesawGamepadMotor {
    //% block="M1"
    M1 = 0,
    //% block="M2"
    M2 = 1
}

enum SeesawGamepadMode {
    //% block="smooth"
    //% block.loc.pl="lagodny"
    Smooth = 0,

    //% block="dynamic"
    //% block.loc.pl="dynamiczny"
    Dynamic = 1
}

//% color=#167D9A
//% icon="\uf11b"
//% block="Adafruit Seesaw Gamepad"
namespace seesawGamepad {

    const MASK = 0x00010067
    const EVENT_BASE = 8700

    const buttonPins = [5, 1, 6, 2, 0, 16]

    class GamepadState {

        active: boolean
        address: number

        rawX: number
        rawY: number

        centerX: number
        centerY: number

        percentX: number
        percentY: number

        reverseX: boolean
        reverseY: boolean

        deadZone: number
        holdTime: number
        debounce: number

        mode: SeesawGamepadMode

        rawButtons: boolean[]
        buttons: boolean[]
        held: boolean[]

        changeTime: number[]
        pressTime: number[]
        duration: number[]

        calibrating: boolean

        constructor() {

            this.active = false
            this.address = 0x50

            this.rawX = 512
            this.rawY = 512

            this.centerX = 512
            this.centerY = 512

            this.percentX = 0
            this.percentY = 0

            this.reverseX = true
            this.reverseY = true

            this.deadZone = 5
            this.holdTime = 1000
            this.debounce = 30

            this.mode = SeesawGamepadMode.Smooth

            this.rawButtons = [
                false, false, false,
                false, false, false
            ]

            this.buttons = [
                false, false, false,
                false, false, false
            ]

            this.held = [
                false, false, false,
                false, false, false
            ]

            this.changeTime = [0, 0, 0, 0, 0, 0]
            this.pressTime = [0, 0, 0, 0, 0, 0]
            this.duration = [0, 0, 0, 0, 0, 0]

            this.calibrating = false
        }
    }

    let pads: GamepadState[] = [
        new GamepadState(),
        new GamepadState(),
        new GamepadState(),
        new GamepadState()
    ]

    let backgroundStarted = false
    let busBusy = false

    function lockBus(): void {

        while (busBusy) {
            basic.pause(1)
        }

        busBusy = true
    }

    function unlockBus(): void {
        busBusy = false
    }

    function writeGPIO(
        address: number,
        register: number,
        value: number
    ): number {

        let buffer = pins.createBuffer(6)

        buffer[0] = 0x01
        buffer[1] = register

        buffer.setNumber(
            NumberFormat.UInt32BE,
            2,
            value
        )

        lockBus()

        let status = pins.i2cWriteBuffer(
            address,
            buffer,
            false
        )

        basic.pause(20)

        unlockBus()

        return status
    }

    function readGPIO(address: number): number {

        lockBus()

        pins.i2cWriteNumber(
            address,
            0x0104,
            NumberFormat.UInt16BE,
            false
        )

        basic.pause(2)

        let value = pins.i2cReadNumber(
            address,
            NumberFormat.UInt32BE,
            false
        )

        unlockBus()

        return value & MASK
    }

    function readADC(
        address: number,
        channel: number
    ): number {

        lockBus()

        pins.i2cWriteNumber(
            address,
            0x0907 + channel,
            NumberFormat.UInt16BE,
            false
        )

        basic.pause(5)

        let value = pins.i2cReadNumber(
            address,
            NumberFormat.UInt16BE,
            false
        )

        unlockBus()

        return Math.max(
            0,
            Math.min(1023, value)
        )
    }

    function calculatePercent(
        value: number,
        center: number,
        deadZone: number,
        reverse: boolean
    ): number {

        let result = 0

        if (value >= center) {

            result = (value - center) * 100 /
                Math.max(1, 1023 - center)

        } else {

            result = (value - center) * 100 /
                Math.max(1, center)
        }

        result = Math.round(result)

        if (Math.abs(result) <= deadZone) {
            result = 0
        }

        if (reverse) {
            result = -result
        }

        return Math.max(
            -100,
            Math.min(100, result)
        )
    }

    function eventSource(
        gamepad: number,
        button: number
    ): number {

        return EVENT_BASE + gamepad * 6 + button
    }

    function updateGamepad(index: number): void {

        let pad = pads[index]

        if (!pad.active || pad.calibrating) {
            return
        }

        pad.rawX = readADC(pad.address, 14)
        pad.rawY = readADC(pad.address, 15)

        pad.percentX = calculatePercent(
            pad.rawX,
            pad.centerX,
            pad.deadZone,
            pad.reverseX
        )

        pad.percentY = calculatePercent(
            pad.rawY,
            pad.centerY,
            pad.deadZone,
            pad.reverseY
        )

        let gpio = readGPIO(pad.address)
        let now = input.runningTime()

        for (let i = 0; i < 6; i++) {

            let state =
                (gpio & (1 << buttonPins[i])) == 0

            if (state != pad.rawButtons[i]) {

                pad.rawButtons[i] = state
                pad.changeTime[i] = now
            }

            if (
                now - pad.changeTime[i] >= pad.debounce
            ) {

                if (state && !pad.buttons[i]) {

                    pad.buttons[i] = true
                    pad.held[i] = false
                    pad.pressTime[i] = now

                    control.raiseEvent(
                        eventSource(index, i),
                        SeesawGamepadEvent.Pressed
                    )
                }

                if (!state && pad.buttons[i]) {

                    pad.buttons[i] = false
                    pad.held[i] = false

                    pad.duration[i] =
                        now - pad.pressTime[i]

                    control.raiseEvent(
                        eventSource(index, i),
                        SeesawGamepadEvent.Released
                    )
                }
            }

            if (
                state &&
                pad.buttons[i] &&
                !pad.held[i] &&
                now - pad.pressTime[i] >= pad.holdTime
            ) {

                pad.held[i] = true

                control.raiseEvent(
                    eventSource(index, i),
                    SeesawGamepadEvent.Held
                )
            }
        }
    }

    function startBackground(): void {

        if (backgroundStarted) {
            return
        }

        backgroundStarted = true

        control.inBackground(function () {

            while (true) {

                for (let i = 0; i < 4; i++) {

                    if (pads[i].active) {
                        updateGamepad(i)
                    }
                }

                basic.pause(10)
            }
        })
    }

    //% block="initialize gamepad $gamepad at I2C address $address"
    //% block.loc.pl="inicjalizuj gamepad $gamepad z adresem I2C $address"
    //% weight=100
    export function initialize(
        gamepad: SeesawGamepadNumber,
        address: SeesawGamepadAddress
    ): void {

        for (let i = 0; i < 4; i++) {

            if (
                i != gamepad &&
                pads[i].active &&
                pads[i].address == address
            ) {
                return
            }
        }

        let pad = new GamepadState()

        pads[gamepad].active = false
        pads[gamepad] = pad

        pad.address = address

        lockBus()

        let status = pins.i2cWriteBuffer(
            address,
            hex`007FFF`,
            false
        )

        unlockBus()

        if (status != 0) {
            return
        }

        basic.pause(1000)

        let status1 = writeGPIO(address, 0x03, MASK)
        let status2 = writeGPIO(address, 0x0B, MASK)
        let status3 = writeGPIO(address, 0x05, MASK)
        let status4 = writeGPIO(address, 0x08, MASK)

        if (
            status1 != 0 ||
            status2 != 0 ||
            status3 != 0 ||
            status4 != 0
        ) {
            return
        }

        basic.pause(200)

        pad.active = true

        calibrate(gamepad)

        startBackground()
    }

    //% block="calibrate joystick of gamepad $gamepad"
    //% block.loc.pl="kalibruj joystick gamepada $gamepad"
    //% weight=95
    export function calibrate(
        gamepad: SeesawGamepadNumber
    ): boolean {

        let pad = pads[gamepad]

        if (!pad.active || pad.calibrating) {
            return false
        }

        pad.calibrating = true

        pad.percentX = 0
        pad.percentY = 0

        basic.pause(500)

        let sumX = 0
        let sumY = 0

        let minX = 1023
        let maxX = 0
        let minY = 1023
        let maxY = 0

        for (let i = 0; i < 32; i++) {

            let x = readADC(pad.address, 14)
            let y = readADC(pad.address, 15)

            sumX += x
            sumY += y

            minX = Math.min(minX, x)
            maxX = Math.max(maxX, x)

            minY = Math.min(minY, y)
            maxY = Math.max(maxY, y)

            basic.pause(10)
        }

        let cx = Math.round(sumX / 32)
        let cy = Math.round(sumY / 32)

        let valid =
            cx >= 350 && cx <= 650 &&
            cy >= 350 && cy <= 650 &&
            maxX - minX <= 30 &&
            maxY - minY <= 30

        if (valid) {

            pad.centerX = cx
            pad.centerY = cy
        }

        pad.calibrating = false

        return valid
    }

    //% block="gamepad $gamepad is initialized"
    //% block.loc.pl="gamepad $gamepad jest zainicjalizowany"
    //% weight=94
    export function isInitialized(
        gamepad: SeesawGamepadNumber
    ): boolean {

        return pads[gamepad].active
    }

    //% block="gamepad $gamepad joystick $axis percent"
    //% block.loc.pl="gamepad $gamepad wychylenie joysticka $axis %"
    //% weight=90
    export function joystickPercent(
        gamepad: SeesawGamepadNumber,
        axis: SeesawGamepadAxis
    ): number {

        if (axis == SeesawGamepadAxis.X) {
            return pads[gamepad].percentX
        }

        return pads[gamepad].percentY
    }

    //% block="gamepad $gamepad joystick $axis raw value"
    //% block.loc.pl="gamepad $gamepad surowa wartosc joysticka $axis"
    //% weight=89
    export function joystickRaw(
        gamepad: SeesawGamepadNumber,
        axis: SeesawGamepadAxis
    ): number {

        if (axis == SeesawGamepadAxis.X) {
            return pads[gamepad].rawX
        }

        return pads[gamepad].rawY
    }

    //% block="gamepad $gamepad button $button is pressed"
    //% block.loc.pl="gamepad $gamepad przycisk $button jest nacisniety"
    //% weight=85
    export function isPressed(
        gamepad: SeesawGamepadNumber,
        button: SeesawGamepadButton
    ): boolean {

        return pads[gamepad].buttons[button]
    }

    //% block="on gamepad $gamepad button $button $event"
    //% block.loc.pl="gdy gamepad $gamepad przycisk $button $event"
    //% weight=84
    export function onButton(
        gamepad: SeesawGamepadNumber,
        button: SeesawGamepadButton,
        event: SeesawGamepadEvent,
        handler: () => void
    ): void {

        control.onEvent(
            eventSource(gamepad, button),
            event,
            handler
        )
    }

    //% block="gamepad $gamepad button $button press duration (ms)"
    //% block.loc.pl="gamepad $gamepad czas nacisniecia przycisku $button (ms)"
    //% weight=83
    export function buttonDuration(
        gamepad: SeesawGamepadNumber,
        button: SeesawGamepadButton
    ): number {

        let pad = pads[gamepad]

        if (pad.buttons[button]) {

            return input.runningTime() -
                pad.pressTime[button]
        }

        return pad.duration[button]
    }

    //% block="set gamepad $gamepad motor mode $mode"
    //% block.loc.pl="ustaw gamepad $gamepad tryb silnikow $mode"
    //% weight=75
    export function setMotorMode(
        gamepad: SeesawGamepadNumber,
        mode: SeesawGamepadMode
    ): void {

        pads[gamepad].mode = mode
    }

    //% block="gamepad $gamepad motor $motor speed"
    //% block.loc.pl="gamepad $gamepad predkosc silnika $motor"
    //% weight=74
    export function motorSpeed(
        gamepad: SeesawGamepadNumber,
        motor: SeesawGamepadMotor
    ): number {

        let pad = pads[gamepad]

        let x = pad.percentX
        let y = pad.percentY

        if (pad.mode == SeesawGamepadMode.Smooth) {

            x = x * Math.abs(x) / 100
            y = y * Math.abs(y) / 100
        }

        let m1 = y + x
        let m2 = y - x

        let maximum = Math.max(
            100,
            Math.max(
                Math.abs(m1),
                Math.abs(m2)
            )
        )

        m1 = Math.round(m1 * 100 / maximum)
        m2 = Math.round(m2 * 100 / maximum)

        if (motor == SeesawGamepadMotor.M1) {
            return m1
        }

        return m2
    }

    //% block="set gamepad $gamepad dead zone to $value percent"
    //% block.loc.pl="ustaw gamepad $gamepad martwa strefe na $value %"
    //% value.min=0 value.max=50 value.defl=5
    //% weight=60
    //% advanced=true
    export function setDeadZone(
        gamepad: SeesawGamepadNumber,
        value: number
    ): void {

        pads[gamepad].deadZone =
            Math.max(0, Math.min(50, value))
    }

    //% block="set gamepad $gamepad hold time to $milliseconds ms"
    //% block.loc.pl="ustaw gamepad $gamepad czas przytrzymania na $milliseconds ms"
    //% milliseconds.min=100
    //% milliseconds.max=10000
    //% milliseconds.defl=1000
    //% weight=59
    //% advanced=true
    export function setHoldTime(
        gamepad: SeesawGamepadNumber,
        milliseconds: number
    ): void {

        pads[gamepad].holdTime =
            Math.max(100, Math.min(10000, milliseconds))
    }

    //% block="set gamepad $gamepad joystick center X $x Y $y"
    //% block.loc.pl="ustaw gamepad $gamepad srodek joysticka X $x Y $y"
    //% x.min=1 x.max=1022 x.defl=512
    //% y.min=1 y.max=1022 y.defl=512
    //% weight=58
    //% advanced=true
    export function setCenter(
        gamepad: SeesawGamepadNumber,
        x: number,
        y: number
    ): void {

        pads[gamepad].centerX =
            Math.max(1, Math.min(1022, x))

        pads[gamepad].centerY =
            Math.max(1, Math.min(1022, y))
    }

    //% block="gamepad $gamepad joystick $axis center"
    //% block.loc.pl="gamepad $gamepad srodek joysticka $axis"
    //% weight=57
    //% advanced=true
    export function getCenter(
        gamepad: SeesawGamepadNumber,
        axis: SeesawGamepadAxis
    ): number {

        if (axis == SeesawGamepadAxis.X) {
            return pads[gamepad].centerX
        }

        return pads[gamepad].centerY
    }

    //% block="set gamepad $gamepad axis $axis reversed $reverse"
    //% block.loc.pl="ustaw gamepad $gamepad odwrocenie osi $axis na $reverse"
    //% reverse.shadow=toggleOnOff
    //% reverse.defl=true
    //% weight=56
    //% advanced=true
    export function setReverse(
        gamepad: SeesawGamepadNumber,
        axis: SeesawGamepadAxis,
        reverse: boolean
    ): void {

        if (axis == SeesawGamepadAxis.X) {

            pads[gamepad].reverseX = reverse

        } else {

            pads[gamepad].reverseY = reverse
        }
    }

    //% block="gamepad $gamepad I2C address"
    //% block.loc.pl="gamepad $gamepad adres I2C"
    //% weight=55
    //% advanced=true
    export function getAddress(
        gamepad: SeesawGamepadNumber
    ): number {

        return pads[gamepad].address
    }
}