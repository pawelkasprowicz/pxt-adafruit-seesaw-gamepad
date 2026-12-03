adres = 0x50
maska = 0x00010067

numery = [5, 1, 6, 2, 0, 16]
nazwy = ["A", "B", "X", "Y", "SELECT", "START"]

serial.redirect_to_usb()
basic.pause(1000)

# Reset Seesaw
pins.i2c_write_buffer(adres, hex("007FFF"), False)
basic.pause(500)

# Konfiguracja wejsc
pins.i2c_write_buffer(adres, hex("010300010067"), False)
basic.pause(10)

# Wlaczenie rezystorow PULL-UP
pins.i2c_write_buffer(adres, hex("010B00010067"), False)
basic.pause(10)

# Podciaganie do VCC
pins.i2c_write_buffer(adres, hex("010500010067"), False)
basic.pause(100)

def odczytaj_gpio():
    pins.i2c_write_number(adres,
        0x0104,
        NumberFormat.UINT16_BE,
        False)

    basic.pause(2)

    return pins.i2c_read_number(adres,
        NumberFormat.UINT32_BE,
        False) & maska

poprzedni = odczytaj_gpio()

serial.write_line("======================")
serial.write_line("ADAFRUIT GAMEPAD 5743")
serial.write_line("TEST PRZYCISKOW V6")
serial.write_line("======================")

serial.write_line("OCZEKIWANY STAN: " + str(maska))
serial.write_line("ODCZYTANY STAN: " + str(poprzedni))

if poprzedni == maska:
    serial.write_line("PULL-UP OK")
    basic.show_icon(IconNames.YES)
else:
    serial.write_line("PULL-UP ERROR")
    basic.show_icon(IconNames.NO)

serial.write_line("TEST GOTOWY")

def on_forever():
    global poprzedni

    aktualny = odczytaj_gpio()

    if aktualny != poprzedni:
        for i in range(6):
            bit = 1 << numery[i]

            if (aktualny & bit) != (poprzedni & bit):
                if (aktualny & bit) == 0:
                    serial.write_line(nazwy[i] + ": NACISNIETO")
                else:
                    serial.write_line(nazwy[i] + ": ZWOLNIONO")

        poprzedni = aktualny

    basic.pause(20)

basic.forever(on_forever)