import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISizeChart extends Document {
  title: string;
  imageUrl: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const SizeChartSchema: Schema = new Schema(
  {
    title: { type: String, default: '', trim: true },
    imageUrl: { type: String, required: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const SizeChart: Model<ISizeChart> =
  mongoose.models.SizeChart || mongoose.model<ISizeChart>('SizeChart', SizeChartSchema);
export default SizeChart;
