"""
Official DCEEE Laboratory Equipment Inventory Seed Data.
Preserved directly from the project's original Python backend (BS EE, BSCPE, BS ECE sheets).
Total catalog entries: 88 items (44 EE + 27 CPE + 17 ECE).
"""

EE_ITEMS = [  # BS EE sheet
    ("DC Power Supply", 41),
    ("Digital Multimeter (DMM)", 5),
    ("Breadboard", 41),
    ("Oscilloscope", 7),
    ("Desktop Computer", 40),
    ("Function Generator", 5),
    ("Semiconductor Devices", 1),
    ("FET Fundamentals", 1),
    ("Operational Amplifier Circuit Board", 1),
    ("Transducer and Transmitter Training Module", 1),
    ("PLC Training Module with simulation software for PLC", 1),
    ("Circuit Training kit/Module Analog/digital Multimeter", 1),
    ("Available freeware for circuit analysis (capable of doing DC analysis, transient analysis, AC analysis)", 1),
    ("Circuit training kit/module", 1),
    ("Three-phase power supply", 1),
    ("Single-phase wattmeter", 1),
    ("Lamp loads", 1),
    ("3-phase inductive load", 1),
    ("DC compound machine", 1),
    ("Cage rotor induction machine", 1),
    ("Slip ring machine", 1),
    ("Experimental Module for sensors, transducers, transmitters, and actuators", 1),
    ("Pressure Control Training Module", 1),
]

CPE_ITEMS = [  # BSCPE sheet
    ("Complete set of computer system", 40),
    ("Function generator", 5),
    ("Oscilloscope", 7),
    ("Breadboard", 41),
    ("Programming language environment", 1),
    ("Open or commercial simulation tools in Logic Circuits and Design", 1),
    ("Logic probe", 5),
    ("Complete set of PCB etching tools", 1),
    ("Complete set of network cable fabrication tools", 5),
    ("Network operating system", 1),
    ("Switch/hub", 3),
    ("Router", 2),
    ("Microprocessor or microcontroller", 0),
    ("I/O devices", 1),
]

ECE_ITEMS = [  # BS ECE sheet
    ("Power Supplies", 41),
    ("Signal Generators", 5),
    ("Oscilloscope", 7),
    ("Digital Multimeter", 5),
    ("Spectrum Analyzer", 2),
    ("PLC", 1),
    ("Analog Communications Trainer", 2),
    ("Digital Communications Trainer", 2),
    ("Antenna Trainer", 1),
    ("Optical Communications Trainer", 1),
    ("Microcontroller Trainer", 1),
]

INVENTORY_SOURCES = [
    ("EE", "BS EE", EE_ITEMS),
    ("CPE", "BSCPE", CPE_ITEMS),
    ("ECE", "BS ECE", ECE_ITEMS),
]

PROGRAMS = [
    ("EE", "BS EE"),
    ("CPE", "BSCPE"),
    ("ECE", "BS ECE"),
]
