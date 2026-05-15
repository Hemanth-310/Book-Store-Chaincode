# Book Store Chaincode

[![Hyperledger Fabric](https://img.shields.io/badge/Hyperledger%20Fabric-2.2-blue)](https://www.hyperledger.org/use/fabric)
[![Node.js](https://img.shields.io/badge/Node.js-14--18-green)](https://nodejs.org/)

A Hyperledger Fabric smart contract project for managing bookstore operations using separate chaincodes for inventory and sales management.

## Structure

```bash
bookstore-chaincode/
│
├── chaincode-inventory/
│   ├── index.js
│   ├── package.json
│   └── package-lock.json
│
├── chaincode-sales/
│   ├── index.js
│   ├── package.json
│   └── package-lock.json
│
└── .gitignore
```
## 🎯 What This Project Demonstrates

- ✅ **Chaincode-to-Chaincode Invocation** - Sales chaincode calls Inventory chaincode
- ✅ **Atomic Transactions** - Both chaincodes update together or not at all
- ✅ **Multi-Organization Support** - Works with Org1 and Org2 endorsement
- ✅ **Real Business Logic** - Book selling with stock management
- ✅ **Production-Ready Code** - Error handling, logging, complete testing

## 🏗️ Architecture

```bash
Customer buys book
↓
Sales Chaincode (handles sale)
↓
Calls Inventory Chaincode (checks stock)
↓
Calls Inventory Chaincode (reduces stock)
↓
Records sale in own ledger
↓
Atomic commit (ALL or NOTHING)
```

## 📋 Prerequisites

- Hyperledger Fabric 2.2+ test network installed
- Node.js 14-18
- Docker and Docker Compose

## 🚀 Deployment Guide

### Step 1: Clone and Install Dependencies

```bash
git clone https://github.com/Hemanth-310/Book-Store-Chaincode.git
cd Book-Store-Chaincode
cd chaincode-inventory && npm install && cd ..
cd chaincode-sales && npm install && cd ..
```

### Step 2: Start the Network

```bash
cd ~/fabric-samples/test-network
./network.sh down
./network.sh up createChannel -c mychannel -ca -s couchdb
```

### Step 3: Set Environment for Org1

```bash
export PATH=${PWD}/../bin:$PATH
export FABRIC_CFG_PATH=${PWD}/../config/
export CORE_PEER_TLS_ENABLED=true
export CORE_PEER_LOCALMSPID="Org1MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp
export CORE_PEER_ADDRESS=localhost:7051
```

### Step 4: Package Chaincodes

```bash
cd ~/fabric-samples/test-network
peer lifecycle chaincode package inventory.tar.gz --path ~/Book-Store-Chaincode/chaincode-inventory --lang node --label inventory_1.0
peer lifecycle chaincode package sales.tar.gz --path ~/Book-Store-Chaincode/chaincode-sales --lang node --label sales_1.0
```

### Step 5: Install on Org1

```bash
peer lifecycle chaincode install inventory.tar.gz
peer lifecycle chaincode install sales.tar.gz
```

### Step 6: Install on Org2

```bash
cd ~/fabric-samples/test-network
export PATH=${PWD}/../bin:$PATH
export FABRIC_CFG_PATH=${PWD}/../config/
export CORE_PEER_TLS_ENABLED=true
export CORE_PEER_LOCALMSPID="Org2MSP"
export CORE_PEER_TLS_ROOTCERT_FILE=${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=${PWD}/organizations/peerOrganizations/org2.example.com/users/Admin@org2.example.com/msp
export CORE_PEER_ADDRESS=localhost:9051

peer lifecycle chaincode install inventory.tar.gz
peer lifecycle chaincode install sales.tar.gz
```

### Step 7: Approve and Commit

```bash
# Get package IDs
peer lifecycle chaincode queryinstalled

# Set your package IDs (replace with actual IDs from above command)
export INVENTORY_PACKAGE_ID=inventory_1.0:YOUR_ID_HERE
export SALES_PACKAGE_ID=sales_1.0:YOUR_ID_HERE

# Approve for Org1
peer lifecycle chaincode approveformyorg -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name inventory --version 1.0 --package-id $INVENTORY_PACKAGE_ID --sequence 1 --tls --cafile ${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem

peer lifecycle chaincode approveformyorg -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name sales --version 1.0 --package-id $SALES_PACKAGE_ID --sequence 1 --tls --cafile ${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem

# Commit (include both peers)
peer lifecycle chaincode commit -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name inventory --version 1.0 --sequence 1 --tls --cafile ${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem --peerAddresses localhost:7051 --tlsRootCertFiles ${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt --peerAddresses localhost:9051 --tlsRootCertFiles ${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt

peer lifecycle chaincode commit -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --channelID mychannel --name sales --version 1.0 --sequence 1 --tls --cafile ${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem --peerAddresses localhost:7051 --tlsRootCertFiles ${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt --peerAddresses localhost:9051 --tlsRootCertFiles ${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt
```

### Step 8:Initialize Inventory

```bash
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile ${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem -C mychannel -n inventory --peerAddresses localhost:7051 --tlsRootCertFiles ${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt --peerAddresses localhost:9051 --tlsRootCertFiles ${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt -c '{"function":"InitLedger","Args":[]}'
```

View All Books

```bash
peer chaincode query -C mychannel -n inventory -c '{"function":"GetAllBooks","Args":[]}'
```

Sell a Book (Chaincode-to-Chaincode Invocation)

```bash
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile ${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem -C mychannel -n sales --peerAddresses localhost:7051 --tlsRootCertFiles ${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt --peerAddresses localhost:9051 --tlsRootCertFiles ${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt -c '{"function":"SellBook","Args":["BOOK1","2","John Doe"]}'
```

Verify Stock Reduced

```bash
peer chaincode query -C mychannel -n inventory -c '{"function":"CheckStock","Args":["BOOK1"]}'
```

View Sales Records

```bash
peer chaincode query -C mychannel -n sales -c '{"function":"GetAllSales","Args":[]}'
```
