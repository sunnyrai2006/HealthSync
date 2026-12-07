
import {
    Eye,
    Activity,
    Wind,
    Bone,
    ShieldCheck,
    Droplets,
    Stethoscope,
    Dna,
} from "lucide-react";

export const categories = [
    {
        name: "Eye Screening",
        description: "Check common eye conditions",
        Icon: Eye,
        tint: "blue",
    },
    {
        name: "Skin Screening",
        description: "Analyze skin-related concerns",
        Icon: Activity,
        tint: "pink",
    },
    {
        name: "Respiratory",
        description: "Review chest X-ray images",
        Icon: Wind,
        tint: "green",
    },
    {
        name: "Bone & Joint",
        description: "Explore bone and joint health",
        Icon: Bone,
        tint: "purple",
    },
    {
        name: "Dental",
        description: "Dental image screening",
        Icon: ShieldCheck,
        tint: "orange",
    },
    {
        name: "Kidney",
        description: "Kidney health information",
        Icon: Droplets,
        tint: "blue",
    },
    {
        name: "Liver",
        description: "Liver health information",
        Icon: Stethoscope,
        tint: "pink",
    },
    {
        name: "Diabetes",
        description: "Diabetes risk screening",
        Icon: Droplets,
        tint: "orange",
        inputType: "form",
    },
    {
        name: "Metabolic",
        description: "Metabolic health screening",
        Icon: Dna,
        tint: "purple",
        inputType: "form",
        availability: "coming-soon",
    },
];
