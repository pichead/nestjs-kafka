import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({
  tableName: 'Notifications',
  timestamps: true, // Auto-handles createdAt and updatedAt
  updatedAt: false,  // We only need createdAt, so we can disable updatedAt if preferred, but leaving it as default or disabling is fine. Let's keep updatedAt false to match requested schema.
})
export class Notification extends Model<Notification> {
  @Column({
    type: DataType.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  })
  id: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    unique: true, // PostgreSQL Unique Constraint for safety
  })
  userId: string;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })
  isNoti: boolean;
}
