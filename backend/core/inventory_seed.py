"""
Official DCEEE Laboratory Equipment Inventory Seed Data
(taken from pictures from DCEEE lab computer)
Duplicates were removed/merged with other equipment
Some unborrowable items were removed (e.g. "Desktop computer")
Listed items that were purely software were removed as well
"""

EE_ITEMS = [  # BS EE sheet
    ("DC Power Supply", 41),
    ("Digital Multimeter", 5),
    ("Breadboard", 41),
    ("Oscilloscope", 7),
    ("Function Generator", 5),
    ("Semiconductor Devices", 1),
    ("FET Fundamentals", 1),
    ("Operational Amplifier Circuit Board", 1),
    ("Transducer and Transmitter Training Module", 1),
    ("PLC Training Module with simulation software", 1),
    ("Circuit Training kit/Module", 1),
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
    ("Logic probe", 5),
    ("Complete set of PCB etching tools", 1),
    ("Complete set of network cable fabrication tools", 5),
    ("Switch/hub", 3),
    ("Router", 2),
    ("I/O devices", 1),
]

ECE_ITEMS = [  # BS ECE sheet
    ("Spectrum Analyzer", 2),
    ("Programmable Logic Controller", 1),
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
    ("CPE", "BS CPE"),
    ("ECE", "BS ECE"),
]