-- Database: db_operasional_arcomputer
CREATE DATABASE IF NOT EXISTS db_operasional_arcomputer;
USE db_operasional_arcomputer;

-- Table: pengguna
CREATE TABLE pengguna (
    id_pengguna VARCHAR(25) PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('gudang', 'pemilik') NOT NULL
);

-- Table: supplier
CREATE TABLE supplier (
    id_supplier VARCHAR(25) PRIMARY KEY,
    nama_supplier VARCHAR(100) NOT NULL,
    alamat TEXT,
    no_hp VARCHAR(15)
);

-- Table: pelanggan
CREATE TABLE pelanggan (
    id_pelanggan VARCHAR(25) PRIMARY KEY,
    nama_pelanggan VARCHAR(100) NOT NULL,
    no_hp VARCHAR(15),
    email VARCHAR(100),
    alamat TEXT
);

-- Table: kategori
CREATE TABLE kategori (
    id_kategori VARCHAR(25) PRIMARY KEY,
    nama_kategori VARCHAR(50) NOT NULL,
    deskripsi VARCHAR(255)
);

-- Table: servis
CREATE TABLE servis (
    id_servis VARCHAR(25) PRIMARY KEY,
    id_pelanggan VARCHAR(25),
    id_pengguna VARCHAR(25),
    tanggal_servis DATE NOT NULL,
    keluhan TEXT,
    diagnosis TEXT,
    tindakan TEXT,
    status_servis VARCHAR(30),
    biaya_jasa DECIMAL(12, 2),
    FOREIGN KEY (id_pelanggan) REFERENCES pelanggan(id_pelanggan) ON DELETE SET NULL,
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna) ON DELETE SET NULL
);

-- Table: barang
CREATE TABLE barang (
    id_barang VARCHAR(25) PRIMARY KEY,
    id_kategori VARCHAR(25),
    nama_barang VARCHAR(100) NOT NULL,
    harga_beli DECIMAL(12, 2),
    harga_jual DECIMAL(12, 2),
    stok_gudang INT(11) DEFAULT 0,
    stok_toko INT(11) DEFAULT 0,
    total_stok INT(11) DEFAULT 0,
    FOREIGN KEY (id_kategori) REFERENCES kategori(id_kategori) ON DELETE SET NULL
);

-- Table: penjualan
CREATE TABLE penjualan (
    id_penjualan VARCHAR(25) PRIMARY KEY,
    id_pelanggan VARCHAR(25),
    id_pengguna VARCHAR(25),
    tanggal_penjualan DATE NOT NULL,
    metode_pembayaran VARCHAR(30),
    total_bayar DECIMAL(12, 2),
    FOREIGN KEY (id_pelanggan) REFERENCES pelanggan(id_pelanggan) ON DELETE SET NULL,
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna) ON DELETE SET NULL
);

-- Table: detail_penjualan
CREATE TABLE detail_penjualan (
    id_detail_penjualan VARCHAR(25) PRIMARY KEY,
    id_penjualan VARCHAR(25),
    id_barang VARCHAR(25),
    jumlah INT(11) NOT NULL,
    harga DECIMAL(12, 2) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (id_penjualan) REFERENCES penjualan(id_penjualan) ON DELETE CASCADE,
    FOREIGN KEY (id_barang) REFERENCES barang(id_barang) ON DELETE SET NULL
);


-- Table: pembelian
CREATE TABLE pembelian (
    id_pembelian VARCHAR(25) PRIMARY KEY,
    id_supplier VARCHAR(25),
    id_pengguna VARCHAR(25),
    tanggal_pembelian DATE NOT NULL,
    total_pembelian DECIMAL(12, 2),
    FOREIGN KEY (id_supplier) REFERENCES supplier(id_supplier) ON DELETE SET NULL,
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna) ON DELETE SET NULL
);

-- Table: detail_pembelian
CREATE TABLE detail_pembelian (
    id_detail_pembelian VARCHAR(25) PRIMARY KEY,
    id_pembelian VARCHAR(25),
    id_barang VARCHAR(25),
    jumlah INT(11) NOT NULL,
    harga_beli DECIMAL(12, 2) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (id_pembelian) REFERENCES pembelian(id_pembelian) ON DELETE CASCADE,
    FOREIGN KEY (id_barang) REFERENCES barang(id_barang) ON DELETE SET NULL
);

-- Table: mutasi_stok
CREATE TABLE mutasi_stok (
    id_mutasi VARCHAR(25) PRIMARY KEY,
    id_barang VARCHAR(25),
    tanggal_mutasi DATE NOT NULL,
    jenis_mutasi VARCHAR(30) NOT NULL,
    jumlah INT(11) NOT NULL,
    keterangan VARCHAR(255),
    FOREIGN KEY (id_barang) REFERENCES barang(id_barang) ON DELETE CASCADE
);
