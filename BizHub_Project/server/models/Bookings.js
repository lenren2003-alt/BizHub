import mongoose from 'mongoose';

const BookingSchema = mongoose.Schema({
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true },
    items: { type: String },                      // short summary, e.g. "2 x Wash and Fold, 1 x Iron only"
    lines: [{ name: String, unit: String, qty: Number, price: Number }],
    notes: { type: String },
    express: { type: Boolean, default: false },
    location: { type: String },
    dateTime: { type: Date },
    bill: { type: Number, default: 0 },          // in OMR
    status: { type: String, enum: ['pending', 'accepted', 'completed', 'rejected', 'cancelled'], default: 'pending' },
}, { timestamps: true });

const BookingModel = mongoose.model("Bookings", BookingSchema, "Bookings");
export default BookingModel;
