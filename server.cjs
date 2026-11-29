// Copyright (c) 2024 - Present, Bry Onyoni
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE, TITLE AND NON-INFRINGEMENT. IN NO EVENT
// SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR
// OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
// FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
// IN THE SOFTWARE.
require('dotenv').config();/* required for handling your private .env values. */
const { Web3 } = require('web3');/* required for connecting to ethereum classic and its clones. */
const express = require('express');/* required for exposing endpoints to make api calls. */
const crypto = require('crypto');/* required for performing cryptographic calculations and funcitons. */
const cors = require('cors');/* required for configuring cors. */
const fs = require("fs");/* required for performing file reads and writes. */
var bigInt = require("big-integer");/* required for handling calculations involving large numbers. */
var https = require('https');/* DEPRECATED: required for hosting app in secure contexts */
const os = require("os");/* required for reading stats about the indexer's process in the os */
const checkDiskSpace = require("check-disk-space").default;/* required for checking storage capacity available for writing files */
const mime = require("mime-types");/* required for resolving file extensions to their respective mime types */
const { Worker } = require('worker_threads');/* required for spooling up a separate worker thread and for performing background processes. */
const { exec } = require('child_process');/* required for executing os commands */
const path = require('path');/* required for obtaining relative path of program files */
const nacl = require("tweetnacl");/* required for performing encryption work with calls and responses in insecure contexts */
const { Server } = require('socket.io')/* required for running socket services */
const { io } = require("socket.io-client");/* required for connecting to socket services on other indexers */
const { createServer } = require('http');/* required for starting server process */
const webpush = require('web-push');/* required for performing push notifications to registered users of e */
const fs_promises = require('fs/promises');/* required for writing files in server's filesystem */


const app = express();/* initialize an express instance to host endpoints */
app.use(cors());/* enable cors */
app.use(express.json({ limit: "100gb" }));/* limit express to 100gb upload download sizes */
const version = '1.3'/* app version */

const SECRET = process.env.SECRET_KEY;/* secret key for authenticating system admin */
const PRIVATE_KEY_RESOURCE = process.env.PRIVATE_KEY_RESOURCE/* LEGACY */
const CERTIFICATE_RESOURCE = process.env.CERTIFICATE_RESOURCE/* LEGACY */
const HTTPS_PORT = process.env.HTTPS_PORT/* LEGACY */
const AUTO_CERTIFICATE_RENEWAL_ENABLED = process.env.AUTO_CERTIFICATE_RENEWAL == null ? false : (process.env.AUTO_CERTIFICATE_RENEWAL == 'true'); /* LEGACY */
const ENPOINT_UPDATES_ENABLED = process.env.ENPOINT_UPDATES_ENABLED == null ? false : (process.env.ENPOINT_UPDATES_ENABLED == 'true'); /* LEGACY */
const ENDPOINT_URL = process.env.ENDPOINT_URL // <---- set this value to be the domain for this node.
var logStream;/* for handling program logs and error reports */
var sync_block_number = 0;/* block height of classic */
var server_public_key = null;/* public key used to encrypt data on the side of e */
const privacy_address = '0xdC97d6dD8FF673f2A9D7569AcBb0A5df22f70276';/* e's privacy address */
var server_keys = null;/* keys used to encrypt and decrypt data sent from e */
const EMAIL_ADDRESS_RESOURCE = process.env.EMAIL_ADDRESS/* vapid email */
const VAPID_PUBLIC_KEY_RESOURCE = process.env.VAPID_PUBLIC_KEY/* vapid public key */
const VAPID_PRIVATE_KEY_RESOURCE = process.env.VAPID_PRIVATE_KEY/* vapid private key */

const ORIGIN = 'https://page.twentythreeinreverse.com';/* webapp sync domain */
const CACHE_ROOT = path.join(__dirname, 'site-cache');/*  */
const POINTER_FILE = path.join(CACHE_ROOT, 'current.json');
const POLL_MS = 12 * 60 * 60 * 1000;/* frequency to check for changes and updates on sync domain */






/* data object containing all the E5 data. */
var data = {
  'key':'',
  'custom_gateway':'',
  'e':['E25'],
  'E25': {
    'addresses':['0xF3895fe95f423A4EBDdD16232274091a320c5284', '0x839C6155383D4a62E31d4d8B5a6c172E6B71979c', '0xD338118A55B5245b9C9F6d5f03BF9d9eA32c5850', '0xec24050b8E3d64c8be3cFE9a40A59060Cb35e57C', '0xFA85d977875092CA69d010d4EFAc5B0E333ce61E', '0x7dcc9570c2e6df2860a518eEE46fA90E13ef6276', '0x0Bb15F960Dbb856f3Eb33DaE6Cc57248a11a4728'],
    'web3':['https://0xrpc.io/etc', 'https://etc.etcdesktop.com', 'https://rpc.etcmc.xyz', 'https://geth-at.etc-network.info', 'https://rpc.swiftnodes.io/rpc/etc'], 'url':0,
    'first_block':19151130, 'current_block':{}, 'iteration':400_000, 'reorgs':[]
  },
  // 'file_data_capacity':0,
  'max_buyable_capacity':0,
  'price_per_megabyte':[],
  'target_account_e5':'',
  'target_storage_purchase_recipient_account':0,
  'last_checked_storage_block':{},
  'storage_data':{},
  'storage_boot_time':0,
  'metrics':{
    'total_files_stored':0,
    'total_space_utilized':0.0
  },
  'unlimited_basic_storage':false,
  'nitro_link_data':{},
  'color_metrics':{},
  'upload_reservations':{},
  'file_streams':{},
  'free_default_storage':0.0,
  'cold_storage_stream_data_files':{'backup_array':[],},
  'uploaded_files_data':{},
  'target_storage_recipient_accounts':{},
  'last_checked_storage_renewal_block':{},
  'free_default_storage_addresses':{},
  'memory_stats':{},
  'request_stats':{},
  'cold_storage_memory_stats':[],
  'cold_storage_request_stats':[],
  'cold_storage_trends_records':[],
  'hash_data_request_limit':1024,
  'event_data_request_limit':100000,
  'block_mod':10,
  'block_record_sync_time_limit': (135*24*60*60),
  'scheduled_ecids_to_delete':[],
  'is_ecid_delete_scheduled':false,
  'ip_request_time_limit': 1000,
  'certificate_expiry_time':0,
  'target_minimum_balance_amounts':{},
  'data_indexes':{},
  'target_storage_space_unit_denomination_multiplier':1,
  'target_storage_streaming_multiplier':0,
  'voice_calls_subscription_objects':{},
  'cold_storage_socket_data_records':[],
  'cold_storage_tag_price_records':[],
  'socket_section_synchronization': 0,
  'is_synching_socket_with_beacon': false,
  'cold_storage_account_obligations_records':[],
  'cold_storage_entry_file_pointers_records':[],
}

/* E5 contract abis */
const E5_CONTRACT_ABI = [
    { "inputs": [], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "address", "name": "p2", "type": "address" }, { "indexed": true, "internalType": "address", "name": "p3", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e2", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "e3", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "address", "name": "p2", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p8", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p9", "type": "uint256" }, { "indexed": false, "internalType": "address", "name": "p10", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "p11", "type": "uint256" } ], "name": "e4", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "string", "name": "p2", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "e5", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "address", "name": "p2", "type": "address" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e6", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "address", "name": "p1", "type": "address" }, { "indexed": true, "internalType": "address", "name": "p2", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "address[7]", "name": "p5", "type": "address[7]" } ], "name": "e7", "type": "event" }, { "inputs": [ { "internalType": "uint256[2]", "name": "p1", "type": "uint256[2]" }, { "internalType": "address[][]", "name": "p2", "type": "address[][]" }, { "internalType": "uint256[][][]", "name": "p3", "type": "uint256[][][]" }, { "internalType": "string[][][]", "name": "p4", "type": "string[][][]" } ], "name": "e", "outputs": [], "stateMutability": "payable", "type": "function" }, { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" }, { "internalType": "uint256[2]", "name": "p2", "type": "uint256[2]" } ], "name": "f145", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "v1", "type": "uint256" } ], "name": "f147", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" }, { "internalType": "uint256[][][]", "name": "p2", "type": "uint256[][][]" }, { "internalType": "uint256[][]", "name": "p3", "type": "uint256[][]" }, { "internalType": "string[][]", "name": "p4", "type": "string[][]" }, { "internalType": "uint256[]", "name": "p5", "type": "uint256[]" } ], "name": "f157", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "address[]", "name": "p2", "type": "address[]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f167", "outputs": [ { "internalType": "uint256[]", "name": "", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" } ], "name": "f2023", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f206", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f280", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f287", "outputs": [ { "internalType": "uint256[4][]", "name": "v1", "type": "uint256[4][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" } ], "name": "f289", "outputs": [ { "internalType": "address", "name": "", "type": "address" } ], "stateMutability": "view", "type": "function" }, { "inputs": [], "name": "f5300g", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" }
];
const E52_CONTRACT_ABI = [
    { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" } ], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p8", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "string", "name": "p1", "type": "string" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "string", "name": "p4", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e2", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "string", "name": "p3", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "e3", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "string", "name": "p4", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e4", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "string", "name": "p4", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e5", "type": "event" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f132", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" } ], "name": "f133", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f134", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" } ], "name": "f135", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f136", "outputs": [], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f137", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p2", "type": "uint256[]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f138", "outputs": [], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" }, { "internalType": "string[][]", "name": "p3", "type": "string[][]" }, { "internalType": "uint256[]", "name": "p4", "type": "uint256[]" } ], "name": "f158", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" }, { "internalType": "uint256", "name": "p3", "type": "uint256" }, { "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "f171", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p2", "type": "uint256[]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f188", "outputs": [ { "internalType": "uint256[]", "name": "", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f193", "outputs": [], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f211", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f217", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f244", "outputs": [], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f254", "outputs": [ { "internalType": "bool[]", "name": "", "type": "bool[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" } ], "name": "f255", "outputs": [ { "internalType": "bool[][]", "name": "", "type": "bool[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" }, { "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "f256", "outputs": [ { "internalType": "uint256[][]", "name": "", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p2", "type": "uint256[]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f257", "outputs": [], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[][5][5]", "name": "p1", "type": "uint256[][5][5]" }, { "internalType": "uint256[21]", "name": "p2", "type": "uint256[21]" } ], "name": "f275", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" } ], "name": "f283", "outputs": [], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f69", "outputs": [], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f94", "outputs": [], "stateMutability": "nonpayable", "type": "function" }
]
const F5_CONTRACT_ABI = [
    { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" } ], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "e2", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "e4", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e5", "type": "event" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" }, { "internalType": "uint256[][][]", "name": "p2", "type": "uint256[][][]" }, { "internalType": "uint256[][]", "name": "p3", "type": "uint256[][]" }, { "internalType": "string[][]", "name": "p4", "type": "string[][]" }, { "internalType": "uint256[]", "name": "p5", "type": "uint256[]" } ], "name": "f159", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][]", "name": "p1", "type": "uint256[][]" } ], "name": "f168", "outputs": [ { "internalType": "uint256[]", "name": "", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f172", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][5]", "name": "p1", "type": "uint256[][5]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f196", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f197", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" } ], "name": "f229", "outputs": [ { "internalType": "uint256[][]", "name": "v1", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" } ], "name": "f235", "outputs": [ { "internalType": "uint256[][]", "name": "v1", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[][][]", "name": "v1", "type": "uint256[][][]" }, { "internalType": "uint256[21]", "name": "p2", "type": "uint256[21]" }, { "internalType": "uint256[][]", "name": "p3", "type": "uint256[][]" } ], "name": "f263", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "id", "type": "uint256" } ], "name": "f73", "outputs": [ { "internalType": "uint256[][]", "name": "", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f74", "outputs": [ { "internalType": "uint256[][][]", "name": "", "type": "uint256[][][]" } ], "stateMutability": "view", "type": "function" }
]
const G5_CONTRACT_ABI = [
    { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" } ], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e2", "type": "event" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f111", "outputs": [ { "internalType": "uint256[][][]", "name": "", "type": "uint256[][][]" } ], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" }, { "internalType": "uint256[][][]", "name": "p2", "type": "uint256[][][]" }, { "internalType": "uint256[][]", "name": "p3", "type": "uint256[][]" } ], "name": "f160", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f174", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256[][]", "name": "p3", "type": "uint256[][]" }, { "internalType": "uint256[][][2]", "name": "p4", "type": "uint256[][][2]" } ], "name": "f200", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][5]", "name": "p1", "type": "uint256[][5]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f238", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" }, { "internalType": "bool", "name": "p2", "type": "bool" } ], "name": "f77", "outputs": [ { "internalType": "uint256[][]", "name": "", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "bool", "name": "p2", "type": "bool" } ], "name": "f78", "outputs": [ { "internalType": "uint256[][][]", "name": "", "type": "uint256[][][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "targets", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" }, { "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "f79", "outputs": [ { "internalType": "uint256[][][]", "name": "", "type": "uint256[][][]" }, { "internalType": "uint256[][4]", "name": "", "type": "uint256[][4]" } ], "stateMutability": "view", "type": "function" }
]
const G52_CONTRACT_ABI = [
    { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" } ], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "archive", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e2", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "e3", "type": "event" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" } ], "name": "f161", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f189", "outputs": [ { "internalType": "uint256", "name": "v3", "type": "uint256" } ], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "bool", "name": "p3", "type": "bool" }, { "internalType": "uint256", "name": "p4", "type": "uint256" }, { "internalType": "uint256", "name": "p5", "type": "uint256" }, { "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "f194", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][][]", "name": "p2", "type": "uint256[][][]" }, { "internalType": "uint256[][][2]", "name": "p3", "type": "uint256[][][2]" } ], "name": "f201", "outputs": [ { "internalType": "uint256[21]", "name": "v2", "type": "uint256[21]" }, { "internalType": "bool[3]", "name": "v3", "type": "bool[3]" } ], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" } ], "name": "f237", "outputs": [ { "internalType": "uint256[][]", "name": "v1", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f266", "outputs": [ { "internalType": "uint256[][]", "name": "v1", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }
]
const H5_CONTRACT_ABI = [
    { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" } ], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p8", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p9", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p10", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "e2", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e3", "type": "event" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" }, { "internalType": "uint256[][][]", "name": "p2", "type": "uint256[][][]" }, { "internalType": "uint256[][]", "name": "p3", "type": "uint256[][]" } ], "name": "f162", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f176", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f179", "outputs": [ { "internalType": "uint256[3]", "name": "v1", "type": "uint256[3]" } ], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][5]", "name": "p1", "type": "uint256[][5]" }, { "internalType": "uint256[4]", "name": "p2", "type": "uint256[4]" }, { "internalType": "bool", "name": "p3", "type": "bool" }, { "internalType": "uint256[][2]", "name": "p4", "type": "uint256[][2]" } ], "name": "f180", "outputs": [ { "internalType": "uint256[3]", "name": "v1", "type": "uint256[3]" } ], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][5]", "name": "p1", "type": "uint256[][5]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f198", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][6]", "name": "p1", "type": "uint256[][6]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f230", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p2", "type": "uint256[]" } ], "name": "f241", "outputs": [ { "internalType": "uint256[4][]", "name": "", "type": "uint256[4][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" } ], "name": "f245", "outputs": [ { "internalType": "uint256[][]", "name": "v1", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f247", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [], "name": "f258", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256", "name": "p3", "type": "uint256" }, { "internalType": "uint256", "name": "p4", "type": "uint256" }, { "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "f286", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" } ], "name": "f85", "outputs": [ { "internalType": "uint256[][]", "name": "", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f86", "outputs": [ { "internalType": "uint256[][][]", "name": "", "type": "uint256[][][]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[][][]", "name": "p1", "type": "uint256[][][]" } ], "name": "f88", "outputs": [ { "internalType": "uint256[][][2]", "name": "", "type": "uint256[][][2]" } ], "stateMutability": "view", "type": "function" }
]
const H52_CONTRACT_ABI = [
    { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" } ], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "e2", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p8", "type": "uint256" } ], "name": "e3", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "string", "name": "p4", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e5", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p8", "type": "uint256" } ], "name": "power", "type": "event" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p2", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" }, { "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "f140", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" } ], "name": "f140e", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" } ], "name": "f163", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][5]", "name": "p1", "type": "uint256[][5]" }, { "internalType": "uint256[]", "name": "p2", "type": "uint256[]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" }, { "internalType": "uint256[][][]", "name": "p4", "type": "uint256[][][]" }, { "internalType": "bool", "name": "p5", "type": "bool" } ], "name": "f182", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][5]", "name": "p1", "type": "uint256[][5]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256", "name": "p3", "type": "uint256" }, { "internalType": "bool", "name": "p4", "type": "bool" }, { "internalType": "bool", "name": "p5", "type": "bool" }, { "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "f184", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f185", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][6]", "name": "p1", "type": "uint256[][6]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f199", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "bool[]", "name": "p2", "type": "bool[]" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" }, { "internalType": "uint256", "name": "p4", "type": "uint256" }, { "internalType": "uint256[][]", "name": "p5", "type": "uint256[][]" }, { "internalType": "uint256[][]", "name": "p6", "type": "uint256[][]" }, { "internalType": "uint256[]", "name": "p7", "type": "uint256[]" } ], "name": "f204", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256[][]", "name": "p3", "type": "uint256[][]" }, { "internalType": "uint256[][]", "name": "p4", "type": "uint256[][]" } ], "name": "f212", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][6]", "name": "p1", "type": "uint256[][6]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f227", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" }, { "internalType": "uint256[]", "name": "p4", "type": "uint256[]" }, { "internalType": "uint256", "name": "p5", "type": "uint256" }, { "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "f270", "outputs": [ { "internalType": "uint256[][]", "name": "v1", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" }
]


/* E5 contract abis on the newer version of e */
const E5_CONTRACT_ABI_NEW = [
  { "inputs": [], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "address", "name": "p2", "type": "address" }, { "indexed": true, "internalType": "address", "name": "p3", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e2", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "e3", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "address", "name": "p2", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p8", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p9", "type": "uint256" }, { "indexed": false, "internalType": "address", "name": "p10", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "p11", "type": "uint256" } ], "name": "e4", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "string", "name": "p2", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "e5", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "address", "name": "p2", "type": "address" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e6", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "address", "name": "p1", "type": "address" }, { "indexed": true, "internalType": "address", "name": "p2", "type": "address" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "address[7]", "name": "p5", "type": "address[7]" } ], "name": "e7", "type": "event" }, { "inputs": [ { "internalType": "uint256[2]", "name": "p1", "type": "uint256[2]" }, { "internalType": "address[][]", "name": "p2", "type": "address[][]" }, { "internalType": "uint256[][][]", "name": "p3", "type": "uint256[][][]" }, { "internalType": "string[][][]", "name": "p4", "type": "string[][][]" } ], "name": "e", "outputs": [], "stateMutability": "payable", "type": "function" }, { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" }, { "internalType": "uint256[2]", "name": "p2", "type": "uint256[2]" } ], "name": "f145", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "v1", "type": "uint256" } ], "name": "f147", "outputs": [ { "internalType": "uint256", "name": "", "type": "uint256" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" }, { "internalType": "uint256[][][]", "name": "p2", "type": "uint256[][][]" }, { "internalType": "uint256[][]", "name": "p3", "type": "uint256[][]" }, { "internalType": "string[][]", "name": "p4", "type": "string[][]" }, { "internalType": "uint256[]", "name": "p5", "type": "uint256[]" } ], "name": "f157", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "address[]", "name": "p2", "type": "address[]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" } ], "name": "f167", "outputs": [ { "internalType": "uint256[]", "name": "", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" } ], "name": "f2023", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f206", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f280", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" } ], "name": "f287", "outputs": [ { "internalType": "uint256[4][]", "name": "v1", "type": "uint256[4][]" }, { "internalType": "address[]", "name": "v2", "type": "address[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256", "name": "p1", "type": "uint256" } ], "name": "f289", "outputs": [ { "internalType": "address", "name": "", "type": "address" } ], "stateMutability": "view", "type": "function" } 
]
const H52_CONTRACT_ABI_NEW = [ 
  { "inputs": [ { "internalType": "address", "name": "p1", "type": "address" } ], "stateMutability": "nonpayable", "type": "constructor" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e1", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "e2", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p8", "type": "uint256" } ], "name": "e3", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "string", "name": "p4", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" } ], "name": "e5", "type": "event" }, { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "uint256", "name": "p1", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p2", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p3", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p4", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p5", "type": "uint256" }, { "indexed": true, "internalType": "uint256", "name": "p6", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p7", "type": "uint256" }, { "indexed": false, "internalType": "uint256", "name": "p8", "type": "uint256" } ], "name": "power", "type": "event" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p2", "type": "uint256[]" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" }, { "internalType": "uint256", "name": "p4", "type": "uint256" } ], "name": "f140", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" } ], "name": "f140e", "outputs": [ { "internalType": "uint256[]", "name": "v1", "type": "uint256[]" } ], "stateMutability": "view", "type": "function" }, { "inputs": [ { "internalType": "address[7]", "name": "p1", "type": "address[7]" } ], "name": "f163", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][6]", "name": "p1", "type": "uint256[][6]" }, { "internalType": "uint256[]", "name": "p2", "type": "uint256[]" }, { "internalType": "uint256", "name": "p3", "type": "uint256" }, { "internalType": "uint256[][][]", "name": "p4", "type": "uint256[][][]" }, { "internalType": "bool", "name": "p5", "type": "bool" } ], "name": "f182", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][5]", "name": "p1", "type": "uint256[][5]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" }, { "internalType": "uint256", "name": "p3", "type": "uint256" }, { "internalType": "bool", "name": "p4", "type": "bool" }, { "internalType": "bool", "name": "p5", "type": "bool" }, { "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "f184", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "components": [ { "internalType": "uint256", "name": "sv1", "type": "uint256" }, { "internalType": "bool", "name": "sv2", "type": "bool" }, { "internalType": "uint256[]", "name": "sv3", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "sv4", "type": "uint256[][]" }, { "internalType": "address[]", "name": "sv5", "type": "address[]" }, { "internalType": "string[][]", "name": "sv6", "type": "string[][]" }, { "internalType": "uint256", "name": "t", "type": "uint256" }, { "internalType": "uint256", "name": "sv7", "type": "uint256" }, { "internalType": "uint256", "name": "sv8", "type": "uint256" }, { "internalType": "uint256[2]", "name": "sv9", "type": "uint256[2]" }, { "internalType": "bool", "name": "sv10", "type": "bool" }, { "internalType": "uint256[]", "name": "sv11", "type": "uint256[]" } ], "internalType": "struct E3.TD", "name": "p1", "type": "tuple" } ], "name": "f185", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][6]", "name": "p1", "type": "uint256[][6]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f199", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "bool[]", "name": "p2", "type": "bool[]" }, { "internalType": "uint256[]", "name": "p3", "type": "uint256[]" }, { "internalType": "uint256", "name": "p4", "type": "uint256" }, { "internalType": "uint256[][]", "name": "p5", "type": "uint256[][]" }, { "internalType": "uint256[][]", "name": "p6", "type": "uint256[][]" }, { "internalType": "uint256[]", "name": "p7", "type": "uint256[]" } ], "name": "f204", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[][6]", "name": "p1", "type": "uint256[][6]" }, { "internalType": "uint256", "name": "p2", "type": "uint256" } ], "name": "f227", "outputs": [], "stateMutability": "nonpayable", "type": "function" }, { "inputs": [ { "internalType": "uint256[]", "name": "p1", "type": "uint256[]" }, { "internalType": "uint256[][]", "name": "p2", "type": "uint256[][]" }, { "internalType": "uint256[]", "name": "p4", "type": "uint256[]" }, { "internalType": "uint256", "name": "p5", "type": "uint256" }, { "internalType": "uint256", "name": "p6", "type": "uint256" } ], "name": "f270", "outputs": [ { "internalType": "uint256[][]", "name": "v1", "type": "uint256[][]" } ], "stateMutability": "view", "type": "function" } 
]




/* object containing all the event data for all the E5s */
var event_data = {
  'E25':{
    'E5':{
      'e1':[], 'e2':[], 'e3':[], 'e4':[], 'e5':[], 'e6':[], 'e7':[],
    },
    'E52':{
      'e1':[], 'e2':[], 'e3':[], 'e4':[], 'e5':[],
    },
    'F5':{
      'e1':[], 'e2':[], 'e5':[], 'e4':[],
    },
    'G5':{
      'e1':[], 'e2':[],
    },
    'G52':{
      'e1':[], 'e2':[], 'e3':[], 'archive':[],
    },
    'H5':{
      'e1':[], 'e2':[], 'e3':[]
    },
    'H52':{
      'e1':[], 'e2':[], 'e3':[], 'e5':[], 'power':[],
    },
  },
}
/* object containing all the ipfs hash data */
var hash_data = {'e':'test'}
/* object containing pointers to the ipfs data stored in files */
var cold_storage_hash_pointers = {}
var cold_storage_event_files = []
var object_types = {} /* object containing all the data types for all the objects tracked in the node */
var start_up_time = Date.now()/* start up time */
var hash_count = 0/* number of ipfs hashes being tracked */
var load_count = 0/* number of ipfs hashes loaded by the node */
var app_key = `e`/* app key */
var pointer_data = {}
var beacon_chain_link = `https://server.twentythreeinreverse.com`
var staged_ecids = {}
var failed_ecids = {'in':[], 'nf':[], 'ni':[], 'ar':[]}
var file_data_steams = {}
var ipAccessTimestamps = {}
const RATE_LIMIT_WINDOW = 24*60*60*1000;/* 24hrs */
const STREAM_DATA_THRESHOLD = 1024*1024*5.3/* 5.3mbs */
const rateLimitMap = new Map();
var upload_view_trends_data = {}
var userKeysMap = new Map();
const endpoint_info = {}
let trafficHistory = [];
const originalFetch = global.fetch;
var e5_charts_data_object = {}
const connected_users = new Map();
const node_connection_map = {}
const socket_data = {}
const rooms = {};
const forward_ids = {};
const socket_transaction_times = {};
const e5_event_loading_status = {};
var tag_price_index_values = {};
var recipient_account_transaction_records = {}
const user_obligation_records = {}
const entry_file_pointers = {}
const connected_users_sub_sockets = {}
const cached_file_data = {}
const cached_translations = {}

webpush.setVapidDetails( `mailto:${EMAIL_ADDRESS_RESOURCE}`, VAPID_PUBLIC_KEY_RESOURCE, VAPID_PRIVATE_KEY_RESOURCE );
const registered_notification_subscriptions = {}

let current = { dir: null, version: null };
let staticHandler = (req, res, next) => next();
let syncing = false;
const inflight = new Map();





/* AES encrypts passed data with specified key, returns encrypted data. */
// function decrypt_storage_data(data, key){
//   try{
//     var bytes = CryptoJS.AES.decrypt(data, key);
//     var originalText = bytes.toString(CryptoJS.enc.Utf8);
//     return originalText
//   }catch(e){
//     return data
//   }
// }

/* decrypts AES encrypted data with the specified key, returns original data */
// function encrypt_storage_data(data, key){
//   var ciphertext = CryptoJS.AES.encrypt(data, key).toString();
//   return ciphertext
// }

/* function responsible for encrypting a given string using a provided password */
async function encrypt_secure_data(text, password){
  const iv = crypto.getRandomValues(new Uint8Array(12)); // AES-GCM needs 12-byte IV
  const key = await get_key_from_password(password, 'f');
  const encoder = new TextEncoder();
  const encoded = encoder.encode(text);

  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    key,
    encoded
  );

  const result = new Uint8Array(iv.length + ciphertext.byteLength);
  result.set(iv, 0);
  result.set(new Uint8Array(ciphertext), iv.length);

  return uint8ToBase64(result); // return as base64 string
}

/* function responsible for decrypting a given string using its required password */
async function decrypt_secure_data(encrypted, password){
  const data = base64ToUint8(encrypted);
  const iv = data.slice(0, 12);
  const ciphertext = data.slice(12);

  const key = await get_key_from_password(password, 'f');
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv },
    key,
    ciphertext
  );
  const decoder = new TextDecoder();
  return decoder.decode(new Uint8Array(decrypted))
}

async function get_key_from_password(password, final_salt) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(final_salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

/* generates a random string with a specified length */
function makeid(length) {
  let result = '';
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const charactersLength = characters.length;
  let counter = 0;
  while (counter < length) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
    counter += 1;
  }
  return result;
}

/* adds a new e5 event object that will contain all the events emitted for a new specified e5 */
function add_new_e5_to_event_data(e5){
  event_data[e5] = {
    'E5':{
      'e1':[], 'e2':[], 'e3':[], 'e4':[], 'e5':[], 'e6':[], 'e7':[],
    },
    'E52':{
      'e1':[], 'e2':[], 'e3':[], 'e4':[], 'e5':[],
    },
    'F5':{
      'e1':[], 'e2':[], 'e5':[], 'e4':[],
    },
    'G5':{
      'e1':[], 'e2':[],
    },
    'G52':{
      'e1':[], 'e2':[], 'e3':[], 'archive':[],
    },
    'H5':{
      'e1':[], 'e2':[], 'e3':[]
    },
    'H52':{
      'e1':[], 'e2':[], 'e3':[], 'e5':[], 'power':[],
    },
  }
}









/* fetches the data from an ipfs node that was uploaded via infura api */
async function fetch_object_data_from_infura(ecid_obj, count){
  await new Promise(resolve => setTimeout(resolve, 1500))
  var cid = ecid_obj['cid']
  if(hash_data[cid] != null || cold_storage_hash_pointers[cid] != null){
    return;
  }

  var gateways = [
    `https://ipfs.io/ipfs/${cid}`
  ]
  var selected_gateway = gateways[0]
  selected_gateway = get_selected_gateway_if_custom_set(cid, selected_gateway)
  try {
    const response = await fetch(selected_gateway);
    if (!response.ok) {
      // console.log(response)
      throw new Error(`Failed to retrieve data from IPFS. Status: ${response}`);
    }
    var object_data = await response.text();
    // data = decrypt_storage_data(data, app_key)
    var parsed_data = attempt_parsing(object_data)
    update_color_metric(parsed_data)
    hash_data[cid] = parsed_data
    load_count++
  } catch (error) {
    // console.log('Error fetching infura file: ', error)
    if(count < 5){
      await new Promise(resolve => setTimeout(resolve, 9500))
      await fetch_object_data_from_infura(ecid_obj, count+1)
    }else{
      const includes = failed_ecids['in'].find(e => e['cid'] === ecid_obj['cid']);
      if(includes == null) failed_ecids['in'].push(ecid_obj);
    }
  }
}

/* fetches the data from an ipfs node that was uploaded via (now discontinued) nft storage api */
async function fetch_objects_data_from_nft_storage (ecid_obj, count){
  var cid = ecid_obj['cid']
  if(hash_data[cid] != null || cold_storage_hash_pointers[cid] != null){
    return;
  }
  var gateways = [
    `https://nftstorage.link/ipfs/${cid}`
  ]
  var selected_gateway = gateways[0]
  selected_gateway = get_selected_gateway_if_custom_set(cid, selected_gateway)
  try {
    const response = await fetch(selected_gateway);
    if (!response.ok) {
      // console.log(response)
      throw new Error(`Failed to retrieve data from IPFS using nft storage. Status: ${response}`);
    }
    var object_data = await response.text();
    // data = decrypt_storage_data(data, app_key)
    var parsed_data = attempt_parsing(object_data)
    update_color_metric(parsed_data)
    hash_data[cid] = parsed_data
    load_count++
  } catch (error) {
    // console.log('Error fetching nft storage file: ', error)
    if(count < 5){
      await new Promise(resolve => setTimeout(resolve, 9500))
      await fetch_objects_data_from_nft_storage(ecid_obj, count+1)
    }else{
      const includes = failed_ecids['nf'].find(e => e['cid'] === ecid_obj['cid']);
      if(includes == null) failed_ecids['nf'].push(ecid_obj)
    }
  }
}

/* returns a link to a specified cid if custom gateway is specified, default gateway otherwise */
function get_selected_gateway_if_custom_set(cid, default_gateway){
  if(data['custom_gateway'] != ''){
    var my_gateway = `${data['custom_gateway']}`
    return my_gateway.replace('cid', cid)
  }else{
    return default_gateway
  }
}

/* fetches data from another nitro node */
async function fetch_data_from_nitro(cid, depth){
  var split_cid_array = cid.split('-');
  var e5_id = split_cid_array[0]
  var nitro_cid = split_cid_array[1]

  if(hash_data[nitro_cid] != null || cold_storage_hash_pointers[nitro_cid] != null){
    console.log('cid already exists...')
    return;
  }
  var nitro_url = get_nitro_link_from_e5_id(e5_id)
  if(nitro_url == null) {
    console.log('nitro url doesnt exist!', e5_id)
    return
  }
  console.log('loading cid', nitro_cid)
  const params = new URLSearchParams({
    arg_string:JSON.stringify({hashes:[nitro_cid]}),
  });
  var request = `${nitro_url}/data/e?${params.toString()}`
  try{
    await new Promise(resolve => setTimeout(resolve, 1100))
    const response = await fetch(request);
    if (!response.ok) {
      console.log('datas',response)
      throw new Error(`Failed to retrieve data. Status: ${response}`);
    }
    var response_data = await response.text();
    var obj = JSON.parse(response_data);
    var object_data = obj['data']
    var cid_data = object_data[nitro_cid]
    console.log('loaded cid data', cid_data)
    var parsed_data = attempt_parsing(cid_data)
    update_color_metric(parsed_data)
    hash_data[nitro_cid] = parsed_data
    load_count++
  }
  catch(e){
    log_error(e)
    if(depth < 3){
      return await fetch_data_from_nitro(cid, depth+1)
    }else{
      const includes = failed_ecids['ni'].find(e => e === cid);
      if(includes == null) failed_ecids['ni'].push(cid)
    }
  }
}

/* fetches data stored in arweave storage */
async function fetch_data_from_arweave(id){
  if(hash_data[id] != null || cold_storage_hash_pointers[id] != null){
    return;
  }
  try{
    const decoded = Buffer.from(id, 'base64').toString();
    // var return_data = await arweave.transactions.getData(decoded, {decode: true, string: true})
    var return_data = await fetch(`https://arweave.net/${decoded}`)
    var object_data = await return_data.text()
    // var decrypted_data = decrypt_storage_data(data)
    var parsed_data = attempt_parsing(object_data)
    update_color_metric(parsed_data)
    hash_data[id] = parsed_data
    load_count++
  }catch(e){
    const includes = failed_ecids['ar'].find(e => e === id);
    if(includes == null) failed_ecids['ar'].push(id)
  }
}

/* updates the metrics for traffic from each color */
function update_color_metric(hash_data){
  var set_color = 'g'
  if(hash_data != null && isJsonObject(hash_data) == true && hash_data['tags'] != null && hash_data['tags']['color'] != null){
    set_color = hash_data['tags']['color']
  }
  try{
    if(data['color_metrics'][set_color] == null) {
      data['color_metrics'][set_color] = 0
    }
    data['color_metrics'][set_color]++
  }catch(e){
    console.log(e)
  }
}

/* returns true if the specified argument is a JSON object */
function isJsonObject(data) {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}

/* attempts to parse a string into a JSON object. Upon failure it returns the argument instead. */
function attempt_parsing(data){
  try{
    var obj = JSON.parse(data)
    if(obj != null){
      return obj
    }else{
      return data
    }
  }catch(e){
    return data
  }
}




/* deconstructs a 'ecid' link, which is a custom link used inside of E5 */
function get_ecid_obj(ecid){
  if(!ecid.includes('.')){
    return {'cid':ecid, 'internal_id':'', 'option':'in'}
  }
  var split_cid_array = ecid.split('.');
  var option = split_cid_array[0]
  var cid = split_cid_array[1]

  var id = cid;
  var internal_id = ''
  if(cid.includes('_')){
    var split_cid_array2 = cid.split('_');
    id = split_cid_array2[0]
    internal_id = split_cid_array2[1]
  }

  return {'cid':id, 'internal_id':internal_id, 'option':option}
}

/* starts the fetching of data stored in multiple ipfs cid links */
async function load_hash_data(cids, ecid_ids){
  // console.log('load_hash_data', 'loading cids:', cids)
  var ecids = []
  var included_cids = []
  for(var i=0; i<cids.length; i++){
    try{
      var ecid_obj = get_ecid_obj(cids[i])
      if(!included_cids.includes(ecid_obj['cid'])){
        ecids.push(ecid_obj)
        included_cids.push(ecid_obj['cid'])
      }
    }
    catch(e){
      log_error({stack:e.toString()})
    }
  }
  if(beacon_chain_link != ''){
    if(included_cids.length > 35){
      const split_array_cid = splitIntoChunks(included_cids, 35)
      for(var i=0; i<split_array_cid.length; i++){
        await load_data_from_beacon_node(split_array_cid[i], 0)
      }
    }else{
      await load_data_from_beacon_node(included_cids, 0)
    }
  }else{
    for(var i=0; i<ecids.length; i++){
      var ecid_obj = ecids[i]
      delete_scheduled_entry_if_exists(ecid_obj['cid'])
      if(hash_data[ecid_obj['cid']] == null && cold_storage_hash_pointers[ecid_obj['cid']] == null){
        if(ecid_obj['option'] == 'in'){
          await fetch_object_data_from_infura(ecid_obj, 0)
        }
        else if(ecid_obj['option'] == 'nf'){
          await fetch_objects_data_from_nft_storage(ecid_obj, 0)
        }
        else if(ecid_obj['option'] == 'ni'){
          await fetch_data_from_nitro(ecid_obj['cid'], 0)
        }
        else if(ecid_obj['option'] == 'ar'){
          await fetch_data_from_arweave(ecid_obj['cid'])
        }
        await new Promise(resolve => setTimeout(resolve, 6000))
      }
    }
  }
}

function splitIntoChunks(arr, chunkSize) {
  const result = [];
  for (let i = 0; i < arr.length; i += chunkSize) {
    result.push(arr.slice(i, i + chunkSize));
  }
  return result;
}

/* loads data from the beacon chain if a link to the node is specified */
async function load_data_from_beacon_node(cids, depth){
  const prepared_cids = []
  cids.forEach(cid_item => {
    var ecid_obj = get_ecid_obj(cid_item)
    var split_cid_array = ecid_obj['cid'].split('-');
    var e5_id = split_cid_array[0]
    var nitro_cid = split_cid_array[1] || ecid_obj['cid']
    prepared_cids.push(nitro_cid)
  });
  const params = new URLSearchParams({
    arg_string:JSON.stringify({hashes: prepared_cids}),
  });
  var request = `${beacon_chain_link}/data/e?${params.toString()}`
  try{
    await new Promise(resolve => setTimeout(resolve, 8000))
    const response = await fetch(request);
    if (!response.ok) {
      console.log('datas',response)
      throw new Error(`Failed to retrieve data. Status:\n ${response.toString()}`);
    }
    var return_data = await response.text();
    var obj = JSON.parse(return_data);
    var object_data = obj['data']
    // console.log('load_data_from_beacon_node','loaded object_data', object_data)
    prepared_cids.forEach(cid => {
      var parsed_data = (object_data[cid])
      if(parsed_data != null){
        update_color_metric(parsed_data)
        hash_data[cid] = parsed_data
        load_count++
      }
      else{
        console.log('load_data_from_beacon_node','cid missing', cid)
      }
    });
  }
  catch(e){
    log_error('load_data_from_beacon_node', e)
    console.log(e)
    if(depth < 3){
      return await load_data_from_beacon_node(cids, depth+1)
    }
    else{
      cids.forEach(cid => {
        const includes = failed_ecids['ni'].find(e => e === cid);
        if(includes == null) failed_ecids['ni'].push(cid)
      });
    }
  }
}



async function load_multiple_events_from_nitro(contract_names, event_ids, e5s, attempt=0){
  const requests = []
  contract_names.forEach((contract_name, index) => {
    const event_id = event_ids[index];
    const e5 = e5s[index]
    const event_request = {'requested_e5':e5, 'requested_contract':contract_name, 'requested_event_id':event_id, 'filter':{}}
    requests.push(event_request)
  });

  console.log('load_multiple_events_from_nitro', `loading: ${requests.length} requests, attempt no ${attempt}`)

  const params = new URLSearchParams({
    arg_string:JSON.stringify({requests:requests}),
  });

  var request = `${beacon_chain_link}/events/e?${params.toString()}`
  try{
    await new Promise(resolve => setTimeout(resolve, 1100))
    const response = await fetch(request);
    if (!response.ok) {
      console.log('all_data2',response)
      throw new Error(`Failed to retrieve data. Status: ${response}`);
    }
    var object_data = await response.text();
    var obj = JSON.parse(object_data);
    return { 'events': obj['data'], 'height': obj['block_heights'], success: true }
  }
  catch(e){
    if(attempt < 4){
      await new Promise(resolve => setTimeout(resolve, 6100))
      return await load_multiple_events_from_nitro(contract_names, event_ids, e5s, attempt+1)
    }
    return { 'events': [], 'height': 0, success: false }
  }
}


async function load_events_from_nitro(contract_name, event_id, e5, filter, attempts=0){
  var event_request = {'requested_e5':e5, 'requested_contract':contract_name, 'requested_event_id':event_id, 'filter':filter}
  const params = new URLSearchParams({
    arg_string:JSON.stringify({requests:[event_request]}),
  });
  var request = `${beacon_chain_link}/events/e?${params.toString()}`
  try{
    await new Promise(resolve => setTimeout(resolve, 1100))
    const response = await fetch(request);
    if (!response.ok) {
      console.log('all_data2',response)
      throw new Error(`Failed to retrieve data. Status: ${response}`);
    }
    var object_data = await response.text();
    var obj = JSON.parse(object_data);
    return { 'events': obj['data'][0], 'height': obj['block_heights'][0] }
  }
  catch(e){
    // console.log(e)
    if(attempts < 4){
      await new Promise(resolve => setTimeout(resolve, 4100))
      return await load_events_from_nitro(contract_name, event_id, e5, filter, attempts+1)
    }
    return { 'events': [], 'height': 0 }
  }
}

/* loads all the events emitted for a specified contract and event type, for a tracked period of time. */
async function load_past_events(contract, event, e5, web3, contract_name, latest, pre_load_data={}, pre_load_data_pos){
  if(beacon_chain_link != '' && data[e5]['current_block'][contract_name+event] == null){
    var event_data_obj;
    var events;
    var height;
    if(pre_load_data['success'] == true){
      event_data_obj = { 'events': pre_load_data['events'][pre_load_data_pos], 'height': pre_load_data['height'][pre_load_data_pos] }
      events = event_data_obj['events']
      height = event_data_obj['height']
    }else{
      event_data_obj = await load_events_from_nitro(contract_name, event, e5, {})
      events = event_data_obj['events']
      height = event_data_obj['height']
    }

    // console.log('load_past_events', e5, contract_name, event, events.length)

    event_data[e5][contract_name][event] = event_data[e5][contract_name][event].concat(events)
    data[e5]['current_block'][contract_name+event] = height
  }else{
    try{
      var starting_block = data[e5]['current_block'][contract_name+event] == null ? data[e5]['first_block'] : data[e5]['current_block'][contract_name+event]

      var iteration = data[e5]['iteration']
      var events = []
      if(latest - starting_block < iteration){
        await new Promise(resolve => setTimeout(resolve, 1100))
        events = await contract.getPastEvents(event, { fromBlock: starting_block, toBlock: latest }, (error, events) => {});
      }else{
        var pos = starting_block
        while (pos < latest) {
          var to = pos+iteration < latest ? pos+iteration : latest
          var from = pos
          await new Promise(resolve => setTimeout(resolve, 1100))
          events = events.concat(await contract.getPastEvents(event, { fromBlock: from, toBlock: to }, (error, events) => {}))
          pos = to+1
        }
      }

      events.forEach(event => {
        delete event.address
        delete event.blockHash
        // delete event.blockNumber
        delete event.data
        delete event.raw
        delete event.signature
        delete event.topics
        delete event.transactionHash
        
        for(var v=0; v<15; v++){
          if(event.returnValues[v] != null){
            delete event.returnValues[v]
          }
        }
      });

      event_data[e5][contract_name][event] = event_data[e5][contract_name][event].concat(events)
      data[e5]['current_block'][contract_name+event] = latest
    }catch(e){
      console.log(e)
    }
  }
  
  post_event_processing(contract_name, events, e5, event)
}

async function load_multiple_past_events(contract, event_names, e5, web3, contract_name, latest){
  try{
    var starting_block = data[e5]['current_block'][contract_name+event_names[0]] == null ? data[e5]['first_block'] : data[e5]['current_block'][contract_name+event_names[0]]

    var iteration = data[e5]['iteration']
    var events = []
    if(latest - starting_block < iteration){
      await new Promise(resolve => setTimeout(resolve, 1100))
      events = await contract.getPastEvents('allEvents', { fromBlock: starting_block, toBlock: latest }, (error, events) => {});
    }else{
      var pos = starting_block
      while (pos < latest) {
        var to = pos+iteration < latest ? pos+iteration : latest
        var from = pos
        await new Promise(resolve => setTimeout(resolve, 1100))
        events = events.concat(await contract.getPastEvents('allEvents', { fromBlock: from, toBlock: to }, (error, events) => {}))
        pos = to+1
      }
    }

    events.forEach(event => {
      delete event.address
      delete event.blockHash
      // delete event.blockNumber
      delete event.data
      delete event.raw
      delete event.signature
      delete event.topics
      delete event.transactionHash
      
      for(var v=0; v<15; v++){
        if(event.returnValues[v] != null){
          delete event.returnValues[v]
        }
      }
    });

    const groups = {}
    for(var e=0; e<events.length; e++){
      const focused_event = events[e]
      const event_name = focused_event["event"]
      if(groups[event_name] == null){
        groups[event_name] = []
      }
      groups[event_name].push(focused_event)
    }

    event_names.forEach(event_name => {
      const event_array = groups[event_name] == null ? [] : groups[event_name]
      event_data[e5][contract_name][event_name] = event_data[e5][contract_name][event_name].concat(event_array)
      data[e5]['current_block'][contract_name+event_name] = latest
      post_event_processing(contract_name, event_array, e5, event_name)
    });
  }catch(e){
    console.log(e)
  }
}

function post_event_processing(contract_name, events, e5, event_name){
  if(events.length > 0){
    if(contract_name == 'E52' && event_name == 'e4'/* Data */){
      //new data events
      var ecids = []
      for(var i=0; i<events.length; i++){
        if(!ecids.includes(events[i].returnValues.p4/* string_data */)){
          ecids.push(events[i].returnValues.p4/* string_data */)
        }
      }
      load_hash_data(ecids)
      add_ecids(ecids)
    }
    else if(contract_name == 'E52' && event_name == 'e5'/* Metadata */){
      //new metadata events
      var ecids = []
      var ecid_ids = []
      for(var i=0; i<events.length; i++){
        if(!ecids.includes(events[i].returnValues.p4/* metadata */)){
          ecids.push(events[i].returnValues.p4/* metadata */)
          ecid_ids.push(events[i].returnValues.p1/* target_obj_id */)
        }
      }
      load_hash_data(ecids, ecid_ids)
      add_ecids(ecids)
      stage_ids_to_track(ecids, ecid_ids, e5)
    }
    else if(contract_name == 'H52' && event_name == 'e5'/* Award */){
      //new award events
      var ecids = []
      for(var i=0; i<events.length; i++){
        if(!ecids.includes(events[i].returnValues.p4/* metadata */)){
          ecids.push(events[i].returnValues.p4/* metadata */)
        }
      }
      load_hash_data(ecids)
      add_ecids(ecids)
    }
    if(contract_name == 'E5' && event_name == 'e1'/* MakeObject */){
      //record all the object types
      for(var i=0; i<events.length; i++){
        if(object_types[e5] == null){
          object_types[e5] = {}
        }
        object_types[e5][parseInt(events[i].returnValues.p1/* object_id */)] = parseInt(events[i].returnValues.p2/* object_type */)
      }
    }
  }
}

/* starts the loading of all the events stored in all the E5 smart contracts for a specified E5 */
async function set_up_listeners(e5) {
  try{
    const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
    const e5_contract = e5 != 'E25' ? new web3.eth.Contract(E5_CONTRACT_ABI_NEW, data[e5]['addresses'][0]) : new web3.eth.Contract(E5_CONTRACT_ABI, data[e5]['addresses'][0]);
    const e52_contract = new web3.eth.Contract(E52_CONTRACT_ABI, data[e5]['addresses'][1]);
    const f5_contract = new web3.eth.Contract(F5_CONTRACT_ABI, data[e5]['addresses'][2]);
    const g5_contract = new web3.eth.Contract(G5_CONTRACT_ABI, data[e5]['addresses'][3]);
    const g52_contract = new web3.eth.Contract(G52_CONTRACT_ABI, data[e5]['addresses'][4]);
    const h5_contract = new web3.eth.Contract(H5_CONTRACT_ABI, data[e5]['addresses'][5]);
    const h52_contract = e5 != 'E25' ? new web3.eth.Contract(H52_CONTRACT_ABI_NEW, data[e5]['addresses'][6]) : new web3.eth.Contract(H52_CONTRACT_ABI, data[e5]['addresses'][6]);
    const latest = Number(await web3.eth.getBlockNumber())
    const t = 3000

    if(beacon_chain_link != '' && data[e5]['current_block']['E5'+'e1'] == null){
      //E5
      const pre_load_data = await load_multiple_events_from_nitro(
        [
          'E5', 'E5', 'E5', 'E5','E5','E5', 'E5',
          'E52', 'E52', 'E52', 'E52', 'E52',
          'F5', 'F5', 'F5', 'F5',
          'G5', 'G5',
          'G52', 'G52', 'G52', 'G52',
          'H5', 'H5', 'H5',
          'H52', 'H52', 'H52', 'H52', 'H52',
        ], 
        [
          'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7',
          'e1', 'e2', 'e3', 'e4', 'e5',
          'e1', 'e2', 'e5', 'e4',
          'e1', 'e2',
          'e1', 'e2', 'e3', 'archive',
          'e1', 'e2', 'e3',
          'e1', 'e2', 'e3', 'e5', 'power',
        ],
        [
          e5, e5, e5, e5, e5, e5, e5,
          e5, e5, e5, e5, e5,
          e5, e5, e5, e5,
          e5, e5,
          e5, e5, e5, e5,
          e5, e5, e5,
          e5, e5, e5, e5, e5,
        ], 
        0
      )
      // console.log('pre_load_data', pre_load_data)
      await load_past_events(e5_contract, 'e1', e5, web3, 'E5', latest, pre_load_data, 0)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e5_contract, 'e2', e5, web3, 'E5', latest, pre_load_data, 1)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e5_contract, 'e3', e5, web3, 'E5', latest, pre_load_data, 2)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e5_contract, 'e4', e5, web3, 'E5', latest, pre_load_data, 3)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e5_contract, 'e5', e5, web3, 'E5', latest, pre_load_data, 4)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e5_contract, 'e6', e5, web3, 'E5', latest, pre_load_data, 5)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e5_contract, 'e7', e5, web3, 'E5', latest, pre_load_data, 6)
      await new Promise(resolve => setTimeout(resolve, t))
      

      //E52
      await load_past_events(e52_contract, 'e1', e5, web3, 'E52', latest, pre_load_data, 7)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e52_contract, 'e2', e5, web3, 'E52', latest, pre_load_data, 8)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e52_contract, 'e3', e5, web3, 'E52', latest, pre_load_data, 9)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e52_contract, 'e4', e5, web3, 'E52', latest, pre_load_data, 10)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(e52_contract, 'e5', e5, web3, 'E52', latest, pre_load_data, 11)
      await new Promise(resolve => setTimeout(resolve, t))
      

      //F5
      await load_past_events(f5_contract, 'e1', e5, web3, 'F5', latest, pre_load_data, 12)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(f5_contract, 'e2', e5, web3, 'F5', latest, pre_load_data, 13)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(f5_contract, 'e5', e5, web3, 'F5', latest, pre_load_data, 14)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(f5_contract, 'e4', e5, web3, 'F5', latest, pre_load_data, 15)
      await new Promise(resolve => setTimeout(resolve, t))

      //G5
      await load_past_events(g5_contract, 'e1', e5, web3, 'G5', latest, pre_load_data, 16)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(g5_contract, 'e2', e5, web3, 'G5', latest, pre_load_data, 17)
      await new Promise(resolve => setTimeout(resolve, t))

      //G52
      await load_past_events(g52_contract, 'e1', e5, web3, 'G52', latest, pre_load_data, 18)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(g52_contract, 'e2', e5, web3, 'G52', latest, pre_load_data, 19)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(g52_contract, 'e3', e5, web3, 'G52', latest, pre_load_data, 20)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(g52_contract, 'archive', e5, web3, 'G52', latest, pre_load_data, 21)
      await new Promise(resolve => setTimeout(resolve, t))

      //H5
      await load_past_events(h5_contract, 'e1', e5, web3, 'H5', latest, pre_load_data, 22)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(h5_contract, 'e2', e5, web3, 'H5', latest, pre_load_data, 23)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(h5_contract, 'e3', e5, web3, 'H5', latest, pre_load_data, 24)
      await new Promise(resolve => setTimeout(resolve, t))

      //H52
      await load_past_events(h52_contract, 'e1', e5, web3, 'H52', latest, pre_load_data, 25)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(h52_contract, 'e2', e5, web3, 'H52', latest, pre_load_data, 26)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(h52_contract, 'e3', e5, web3, 'H52', latest, pre_load_data, 27)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(h52_contract, 'e5', e5, web3, 'H52', latest, pre_load_data, 28)
      await new Promise(resolve => setTimeout(resolve, t))
      await load_past_events(h52_contract, 'power', e5, web3, 'H52', latest, pre_load_data, 29)
      await new Promise(resolve => setTimeout(resolve, t))
    }else{
      //E5
      await load_multiple_past_events(e5_contract, ['e1','e2', 'e3', 'e4', 'e5', 'e6', 'e7'], e5, web3, 'E5', latest)
      await new Promise(resolve => setTimeout(resolve, t))

      //E52
      await load_multiple_past_events(e52_contract, ['e1','e2', 'e3', 'e4', 'e5'], e5, web3, 'E52', latest)
      await new Promise(resolve => setTimeout(resolve, t))

      //F5
      await load_multiple_past_events(f5_contract, ['e1','e2', 'e5', 'e4'], e5, web3, 'F5', latest)
      await new Promise(resolve => setTimeout(resolve, t))

      //G5
      await load_multiple_past_events(g5_contract, ['e1','e2'], e5, web3, 'G5', latest)
      await new Promise(resolve => setTimeout(resolve, t))

      //G52
      await load_multiple_past_events(g52_contract, ['e1','e2', 'e3', 'archive'], e5, web3, 'G52', latest)
      await new Promise(resolve => setTimeout(resolve, t))

      //H5
      await load_multiple_past_events(h5_contract, ['e1','e2','e3'], e5, web3, 'H5', latest)
      await new Promise(resolve => setTimeout(resolve, t))

      //H52
      await load_multiple_past_events(h52_contract, ['e1','e2', 'e3', 'e5', 'power'], e5, web3, 'H52', latest)
      await new Promise(resolve => setTimeout(resolve, t))
    }
    await load_static_data(e5, e5_contract, f5_contract, g5_contract, h5_contract, h52_contract)

    //load nitro links
    await load_nitro_links(e5)
  }catch(e){
    log_error(e)
    console.log(e)
  }
}

async function load_static_data(e5, e5_contract, f5_contract, g5_contract, h5_contract, h52_contract){
  const from_block = data['data_indexes'] != null && data['data_indexes'][e5] != null ? data['data_indexes'][e5]['from_block'] : 0
  const transaction_events = await filter_events(e5, 'E5', 'e4'/* transaction */, {}, {'p':'p9'/* block_number */, 'value':from_block})

  const all_users = {}
  transaction_events.forEach(event_item => {
    const account_id = event_item.returnValues.p1/* sender_account_id */
    const account_address = event_item.returnValues.p2/* sender_address */
    if(all_users[account_id] == null){
      all_users[account_id] = {'address':account_address}
    }
  });

  //load the transaction height for e5
  const transaction_height = await e5_contract.methods.f147(6).call((error, result) => {});

  //load withdraw balance data for each account
  const accounts = Object.keys(all_users)
  const withdraw_balance = await e5_contract.methods.f167(accounts, [], 1).call((error, result) => {});
  const basic_transaction_data = await e5_contract.methods.f287(accounts).call((error, result) => {});
  accounts.forEach((account, index) => {
    all_users[account]['withdraw_balance'] = withdraw_balance[index]
    if(data[e5]['addresses'][0] == '0xF3895fe95f423A4EBDdD16232274091a320c5284'){
      all_users[account]['basic_transaction_data'] = basic_transaction_data[index]
    }else{
      all_users[account]['basic_transaction_data'] = basic_transaction_data[0][index]
    }
  });

  //load the balance in ether for e5
  const E5_balance = await e5_contract.methods.f147(1).call((error, result) => {});

  //load the balances for the main accounts
  /* 
    0 -> end_balance_of_E5
    1 -> spend_balance_of_E5
    2 -> end_balance_of_burn_account
  */
  const exchange_ids = [3, 5, 3]
  const e5_account_ids = [2, 2, 0]
  const depths = [0, 0, 0]
  const token_balances = await h52_contract.methods.f140(exchange_ids, e5_account_ids, depths, 1).call((error, result) => {});
  


  const all_exchange_ids = [3, 5]
  const created_token_data = await h5_contract.methods.f86(all_exchange_ids).call((error, result) => {});


  const main_contract_data = await g5_contract.methods.f78([2], true).call((error, result) => {});
  var primary_account_transaction_data = []
  if(main_contract_data[0][1][39] != 0 && main_contract_data[0][1][40] != 0){
    const primary_acc = main_contract_data[0][1][39];
    if(data[e5]['addresses'][0] == '0xF3895fe95f423A4EBDdD16232274091a320c5284'){
      primary_account_transaction_data = await e5_contract.methods.f287([primary_acc]).call((error, result) => {});
    }
    else{
      primary_account_transaction_data = (await e5_contract.methods.f287([primary_acc]).call((error, result) => {}))[0]
    }
  }


  //record the data in the indexer datapoint
  if(data['data_indexes'][e5] == null){
    data['data_indexes'][e5] = {}
  }
  data['data_indexes'][e5]['transaction_height'] = transaction_height
  data['data_indexes'][e5]['E5_balance'] = E5_balance
  data['data_indexes'][e5]['primary_account_transaction_data'] = primary_account_transaction_data
  
  //record the exchange data
  const token_balances_object = {
    'end_balance_of_E5':token_balances[0], 
    'spend_balance_of_E5':token_balances[1],
    'end_balance_of_burn_account':token_balances[2]
  }
  data['data_indexes'][e5]['token_balances'] = token_balances_object
  const all_exchange_ids_data_object = {}
  all_exchange_ids.forEach((exchange_id, index) => {
    all_exchange_ids_data_object[exchange_id] = created_token_data[index]
  });
  data['data_indexes'][e5]['created_token_data'] = all_exchange_ids_data_object
  if(data['data_indexes'][e5]['e_token_ids'] != null){
    data['data_indexes'][e5]['e_token_balance_data'] = await fetch_balance_data_for_e_tokens(data['data_indexes'][e5]['e_token_ids'], h52_contract)
  }
  
  //record the contract data
  const all_contract_ids_data_object = {}
  all_contract_ids_data_object[2] = main_contract_data[0]
  data['data_indexes'][e5]['created_contract_data'] = all_contract_ids_data_object

  if(transaction_events.length > 0){
    data['data_indexes'][e5]['from_block'] = transaction_events[transaction_events.length -1].returnValues.p9/* block_number */
  }

  if(data['data_indexes'][e5]['boot_time'] == null){
    const boot_events = await filter_events(e5, 'E5', 'e7'/* record_boot_addresses */, {}, {})
    data['data_indexes'][e5]['boot_time'] = {'time': boot_events[0].returnValues.p3/* timestamp */, 'block':boot_events[0].returnValues.p4/* block_number */}
  }

  await fetch_and_write_object_data_in_files(e5, e5_contract, f5_contract, g5_contract, h5_contract, all_users)
}

async function fetch_balance_data_for_e_tokens(exchanges_to_fetch, H52contractInstance){
  if(exchanges_to_fetch.length == 0) return {};

  const balance_data = {}
  const token_balances = await H52contractInstance.methods.f270([5], [exchanges_to_fetch], [0], 1, 0).call((error, result) => {});

  token_balances[0].forEach((balance_item, index) => {
    balance_data[exchanges_to_fetch[index]] = bigInt(balance_item)
  });

  return balance_data
}

function fetch_e_tokens_from_data(exchange_ids, exchange_data){
  const exchanges_to_fetch = []
  for(var i=0; i<exchange_ids.length; i++){
    const focused_exchange_id = exchange_ids[i]
    const focused_exchange_data = exchange_data[i]

    if(focused_exchange_data[3].length == 1 && focused_exchange_data[3][0] == 5 && focused_exchange_data[4][0] == 1 && focused_exchange_data[5][0] == 0){
      exchanges_to_fetch.push(focused_exchange_id)
    }
  }
  return exchanges_to_fetch
}

async function fetch_and_write_object_data_in_files(e5, e5_contract, f5_contract, g5_contract, h5_contract, all_users){
  const latest_block = await e5_contract.methods.f147(3/* get_block_number */).call((error, result) => {});
  if(data['data_indexes'][e5]['block_level_update'] != null){
    const starting_block = data['data_indexes'][e5]['block_level_update']
    const contract_or_proposal_change_events = await load_specific_events_from_block(e5, g5_contract, 'e2', starting_block, latest_block)
    const subscription_change_events = await load_specific_events_from_block(e5, f5_contract, 'e5', starting_block, latest_block)
    const exchange_change_events = await load_specific_events_from_block(e5, h5_contract, 'allEvents', starting_block, latest_block)
    const create_object_events = await load_specific_events_from_block(e5, e5_contract, 'e1', starting_block, latest_block)

    const changed_contracts = []
    const changed_proposals = []
    const changed_subscriptions = []
    const changed_exchanges = []

    contract_or_proposal_change_events.forEach(event_item => {
      const object_id = event_item.returnValues.p1
      if(object_types[e5][object_id] == 30/* 30(contract_obj_id) */){
        if(!changed_contracts.includes(object_id)) changed_contracts.push(object_id);
      }else{
        if(!changed_proposals.includes(object_id)) changed_proposals.push(object_id);
      }
    });

    subscription_change_events.forEach(event_item => {
      const object_id = event_item.returnValues.p1
      if(!changed_subscriptions.includes(object_id)) changed_subscriptions.push(object_id);
    });

    exchange_change_events.forEach(event_item => {
      const object_id = event_item.returnValues.p1
      if(!changed_exchanges.includes(object_id)) changed_exchanges.push(object_id);
    });

    const created_exchanges = []
    const created_subscriptions = []
    const created_contracts = []
    const created_proposals = []
    create_object_events.forEach(event_item => {
      const object_id = event_item.returnValues.p1
      const object_type = event_item.returnValues.p2/* object_type */
      if(object_type == 30/* 30(contract_obj_id) */){
        if(!changed_contracts.includes(object_id)) changed_contracts.push(object_id);
        created_contracts.push(object_id)
      }
      else if(object_type == 32/* 32(consensus_request) */){
        if(!changed_proposals.includes(object_id)) changed_proposals.push(object_id);
        created_proposals.push(object_id)
      }
      else if(object_type == 33/* 33(subscription_object) */){
        if(!changed_subscriptions.includes(object_id)){
          changed_subscriptions.push(object_id);
        }
        created_subscriptions.push(object_id)
      }
      else if(object_type == 31/* 31(token_exchange) */){
        if(!changed_exchanges.includes(object_id)){
          changed_exchanges.push(object_id);
          created_exchanges.push(object_id)
        } 
      }
    });

    const created_contract_data = await g5_contract.methods.f78(changed_contracts, false).call((error, result) => {});
    const created_subscription_data = await f5_contract.methods.f74(changed_subscriptions).call((error, result) => {});
    const created_proposal_data = await g5_contract.methods.f78(changed_proposals, false).call((error, result) => {});
    const created_token_data = await h5_contract.methods.f86(changed_exchanges).call((error, result) => {});

    const all_contract_ids_data_object = {}
    changed_contracts.forEach((contract_id, index) => {
      all_contract_ids_data_object[contract_id] = created_contract_data[index]
    });

    //record the subscription data
    const all_subscription_ids_data_object = {}
    changed_subscriptions.forEach((subscription_id, index) => {
      all_subscription_ids_data_object[subscription_id] = created_subscription_data[index]
    });

    //record the proposal data
    const all_proposal_ids_data_object = {}
    changed_subscriptions.forEach((proposal_id, index) => {
      all_proposal_ids_data_object[proposal_id] = created_proposal_data[index]
    });

    const all_exchange_ids_data_object = {}
    const created_exchanges_objects = []
    const ordered_created_exchange_ids = []
    changed_exchanges.forEach((exchange_id, index) => {
      all_exchange_ids_data_object[exchange_id] = created_token_data[index]
      if(created_exchanges.includes(exchange_id)){
        created_exchanges_objects.push(created_token_data[index])
        ordered_created_exchange_ids.push(exchange_id)
      }
    });
    const e_token_ids = fetch_e_tokens_from_data(ordered_created_exchange_ids, created_exchanges_objects)

    if(created_token_data.length > 0){
      await resolve_objects_in_specific_files(all_exchange_ids_data_object, 31/* 31(token_exchange) */, e5)
    }
    if(created_contract_data.length > 0){
      await resolve_objects_in_specific_files(all_contract_ids_data_object, 30/* 30(contract_obj_id) */, e5)
    }
    if(created_subscription_data.length > 0){
      await resolve_objects_in_specific_files(all_subscription_ids_data_object, 33/* 33(subscription_object) */, e5)
    }
    if(created_proposal_data.length > 0){
      await resolve_objects_in_specific_files(all_proposal_ids_data_object, 32/* 32(consensus_request) */, e5)
    }
    if(Object.keys(all_users).length > 0){
      await resolve_objects_in_specific_files(all_users, 29/* 29(account_obj_id) */, e5)
    }
    data['data_indexes'][e5]['e_token_ids'] = e_token_ids

    if(data['data_indexes'][e5]['changed_data'] == null){
      data['data_indexes'][e5]['changed_data'] = {}
    }

    data['data_indexes'][e5]['changed_data'][latest_block] = {
      exchanges: created_exchanges,
      contracts: created_contracts,
      subscriptions: created_subscriptions,
      proposals: created_proposals,
      users: Object.keys(all_users)
    }

    Object.keys(data['data_indexes'][e5]['changed_data']).forEach(block_number => {
      if(parseInt(block_number) <= (parseInt(latest_block) - 1000)){
        delete data['data_indexes'][e5]['changed_data'][block_number]
      }
    });
  }
  else{
    const object_types_obj = object_types[e5] || {}
    const all_exchange_ids = [].concat(Object.keys(object_types_obj).filter(key => object_types_obj[key] == 31/* 31(token_exchange) */));
    const created_token_data = await h5_contract.methods.f86(all_exchange_ids).call((error, result) => {});
    const e_token_ids = fetch_e_tokens_from_data(all_exchange_ids, created_token_data)

    const all_contract_ids = [].concat(Object.keys(object_types_obj).filter(key => object_types_obj[key] == 30/* 30(contract_obj_id) */));
    const created_contract_data = await g5_contract.methods.f78(all_contract_ids, false).call((error, result) => {});


    const all_subscription_ids = [].concat(Object.keys(object_types_obj).filter(key => object_types_obj[key] == 33/* 33(subscription_object) */));
    const created_subscription_data = await f5_contract.methods.f74(all_subscription_ids).call((error, result) => {});


    const all_proposal_ids = [].concat(Object.keys(object_types_obj).filter(key => object_types_obj[key] == 32/* 32(consensus_request) */));
    const created_proposal_data = await g5_contract.methods.f78(all_proposal_ids, false).call((error, result) => {});


    const all_exchange_ids_data_object = {}
    all_exchange_ids.forEach((exchange_id, index) => {
      all_exchange_ids_data_object[exchange_id] = created_token_data[index]
    });

    const all_contract_ids_data_object = {}
    all_contract_ids.forEach((contract_id, index) => {
      all_contract_ids_data_object[contract_id] = created_contract_data[index]
    });

    //record the subscription data
    const all_subscription_ids_data_object = {}
    all_subscription_ids.forEach((subscription_id, index) => {
      all_subscription_ids_data_object[subscription_id] = created_subscription_data[index]
    });

    //record the proposal data
    const all_proposal_ids_data_object = {}
    all_proposal_ids.forEach((proposal_id, index) => {
      all_proposal_ids_data_object[proposal_id] = created_proposal_data[index]
    });

    if(created_token_data.length > 0){
      await resolve_objects_in_specific_files(all_exchange_ids_data_object, 31/* 31(token_exchange) */, e5)
    }
    if(created_contract_data.length > 0){
      await resolve_objects_in_specific_files(all_contract_ids_data_object, 30/* 30(contract_obj_id) */, e5)
    }
    if(created_subscription_data.length > 0){
      await resolve_objects_in_specific_files(all_subscription_ids_data_object, 33/* 33(subscription_object) */, e5)
    }
    if(created_proposal_data.length > 0){
      await resolve_objects_in_specific_files(all_proposal_ids_data_object, 32/* 32(consensus_request) */, e5)
    }
    if(Object.keys(all_users).length > 0){
      await resolve_objects_in_specific_files(all_users, 29/* 29(account_obj_id) */, e5)
    }

    data['data_indexes'][e5]['e_token_ids'] = e_token_ids
  }

  data['data_indexes'][e5]['block_level_update'] = latest_block
}

async function load_specific_events_from_block(e5, contract, event_name, starting_block, latest){
  var iteration = parseInt(data[e5]['iteration'])
  var events = []
  if(parseInt(latest) - parseInt(starting_block) < iteration){
    events = await contract.getPastEvents(event_name, { fromBlock: starting_block, toBlock: latest }, (error, events) => {});
  }else{
    var pos = parseInt(starting_block)
    while (pos < latest) {
      var to = pos+iteration < latest ? pos+iteration : latest
      var from = pos
      events = events.concat(await contract.getPastEvents(event_name, { fromBlock: from, toBlock: to }, (error, events) => {}))
      pos = to+1
    }
  }
  return events
}

async function resolve_objects_in_specific_files(data_object, data_type, e5){
  const content_redistribution_object = {}
  const object_ids = Object.keys(data_object)
  object_ids.forEach(object_id => {
    const general_bucket_identifier = Math.floor(parseInt(object_id) / 100_000)
    if(content_redistribution_object[general_bucket_identifier] == null){
      content_redistribution_object[general_bucket_identifier] = {}
    }
    content_redistribution_object[general_bucket_identifier][object_id] = data_object[object_id]
  });

  const general_bucket_identifiers = Object.keys(content_redistribution_object)
  if(data['data_indexes'][e5]['general_bucket_identifiers'] == null){
    data['data_indexes'][e5]['general_bucket_identifiers'] = {}
  }
  if(data['data_indexes'][e5]['general_bucket_identifiers'][data_type] == null){
    data['data_indexes'][e5]['general_bucket_identifiers'][data_type] = []
  }

  for(var g=0; g<general_bucket_identifiers.length; g++){
    const focused_general_bucket_identifier = general_bucket_identifiers[g]
    if(!data['data_indexes'][e5]['general_bucket_identifiers'][data_type].includes(focused_general_bucket_identifier)){
      //were writing a new file
      data['data_indexes'][e5]['general_bucket_identifiers'][data_type].push(focused_general_bucket_identifier)
      await write_new_general_bucket_identifier_file(content_redistribution_object[focused_general_bucket_identifier], focused_general_bucket_identifier, data_type, e5)
    }else{
      //were editing a file
      await rewrite_new_general_bucket_identifier_file(content_redistribution_object[focused_general_bucket_identifier], focused_general_bucket_identifier, data_type, e5)
    }
  }
}





async function remove_existing_updates_after_specific_block(e5, reorg_block_number){
  if(data['data_indexes'][e5]['block_level_update'] != null && data['data_indexes'][e5]['changed_data'] != null && data['data_indexes'][e5]['changed_data'].length > 0){
    const starting_block = reorg_block_number

    const selected_blocks = []
    Object.keys(data['data_indexes'][e5]['changed_data']).forEach(block_number => {
      if(parseInt(block_number) >= parseInt(starting_block)){
        selected_blocks.push(block_number)
      }
    });

    const changed_contracts = []
    const changed_proposals = []
    const changed_subscriptions = []
    const changed_exchanges = []
    const changed_users = []

    selected_blocks.forEach(block_number => {
      const data = data['data_indexes'][e5]['changed_data'][block_number]
      data.contracts.forEach(contract_id => {
        if(!changed_contracts.includes(contract_id)){
          changed_contracts.push(contract_id)
        }
      });
      data.exchanges.forEach(exchange_id => {
        if(!changed_exchanges.includes(exchange_id)){
          changed_exchanges.push(exchange_id)
        }
      });
      data.subscriptions.forEach(subscription_id => {
        if(!changed_subscriptions.includes(subscription_id)){
          changed_subscriptions.push(subscription_id)
        }
      });
      data.proposals.forEach(proposal_id => {
        if(!changed_proposals.includes(proposal_id)){
          changed_proposals.push(proposal_id)
        }
      });
      data.users.forEach(user_id => {
        if(!changed_users.includes(user_id)){
          changed_users.push(user_id)
        }
      });
      delete data['data_indexes'][e5]['changed_data'][block_number]
    });

    const all_users = []
    for(var t=0; t<changed_users.length; t++){
      const account_id = changed_users[t]
      const run_events = await filter_events(e5, 'E5', 'e4', {p1: account_id}, {})
      if(run_events.length == 0 || parseInt(run_events[0].returnValues.p9/* block_number */) >= parseInt(starting_block)){
        if(!all_users.includes(account_id)){
          all_users.push(account_id)
        }
      }
    }

    const all_object_ids = [].concat(changed_exchanges, changed_subscriptions, changed_proposals, changed_contracts, all_users)
    if(all_object_ids.length > 0){
      await unresolve_objects_in_specific_files(all_object_ids, e5)
    }

    data['data_indexes'][e5]['block_level_update'] = starting_block
  }
}

async function unresolve_objects_in_specific_files(object_ids, e5){
  const content_redistribution_object = {}
  object_ids.forEach(object_id => {
    const general_bucket_identifier = Math.floor(parseInt(object_id) / 100_000)
    if(content_redistribution_object[general_bucket_identifier] == null){
      content_redistribution_object[general_bucket_identifier] = {}
    }
    content_redistribution_object[general_bucket_identifier][object_id] = data_object[object_id]
  });

  const general_bucket_identifiers = Object.keys(content_redistribution_object)
  if(data['data_indexes'][e5]['general_bucket_identifiers'] == null){
    data['data_indexes'][e5]['general_bucket_identifiers'] = {}
  }
  if(data['data_indexes'][e5]['general_bucket_identifiers'][data_type] == null){
    data['data_indexes'][e5]['general_bucket_identifiers'][data_type] = []
  }

  for(var g=0; g<general_bucket_identifiers.length; g++){
    const focused_general_bucket_identifier = general_bucket_identifiers[g]
    const data_types = [31/* 31(token_exchange) */, 30/* 30(contract_obj_id) */, 33/* 33(subscription_object) */,32/* 32(consensus_request) */, 29/* 29(account_obj_id) */]
    
    for(var d=0; d<data_types.length; d++){
      const data_type = data_types[d]
      if(data['data_indexes'][e5] != null && data['data_indexes'][e5]['general_bucket_identifiers'] != null && data['data_indexes'][e5]['general_bucket_identifiers'][data_type] != null && data['data_indexes'][e5]['general_bucket_identifiers'][data_type].includes(focused_general_bucket_identifier)){
        await delete_existing_general_bucket_identifier_file_objects(content_redistribution_object[focused_general_bucket_identifier], focused_general_bucket_identifier, data_type, e5)
      }
    }
  }
}

async function delete_existing_general_bucket_identifier_file_objects(updated_object, general_bucket_identifier, data_type, e5){
  var cold_storage_obj = await fetch_object_file_by_bucket_identifier(general_bucket_identifier, data_type, e5)
  const modified_object_ids = Object.keys(updated_object)
  modified_object_ids.forEach(object_id => {
    delete cold_storage_obj[object_id]
  });
  await write_new_general_bucket_identifier_file(cold_storage_obj, general_bucket_identifier, data_type, e5)
}




async function write_new_general_bucket_identifier_file(object, general_bucket_identifier, data_type, e5){
  const write_data = JSON.stringify(object, (_, v) => typeof v === 'bigint' ? v.toString() : v);
  var isloading = true;
  const file_name = e5+data_type+general_bucket_identifier.toString()
  var dir = `./object_data`
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
  }
  fs.writeFile(`object_data/${file_name}.json`, write_data, (error) => {
    if (error) {
      log_error(error)
    }else{
      console.log("data written correctly");
    }
    isloading = false
  });

  while (isloading == true) {
    if (isloading == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  cache_read_file(object, `object_data/${file_name}.json`)
}

async function rewrite_new_general_bucket_identifier_file(updated_object, general_bucket_identifier, data_type, e5){
  var cold_storage_obj = await fetch_object_file_by_bucket_identifier(general_bucket_identifier, data_type, e5)
  const modified_object_ids = Object.keys(updated_object)
  modified_object_ids.forEach(object_id => {
    cold_storage_obj[object_id] = updated_object[object_id]
  });
  await write_new_general_bucket_identifier_file(cold_storage_obj, general_bucket_identifier, data_type, e5)
}

async function fetch_object_file_by_bucket_identifier(general_bucket_identifier, data_type, e5){
  var is_loading_file = true
  var cold_storage_obj = {}
  const file_name = e5+data_type+general_bucket_identifier.toString()
  const cached_cold_storage_obj = get_cache_file_if_any(`object_data/${file_name}.json`)
  if(cached_cold_storage_obj != null){
    return cached_cold_storage_obj
  }
  fs.readFile(`object_data/${file_name}.json`, (error, rdata) => {
    if (error) {
      log_error(error)
    }else{
      cold_storage_obj = JSON.parse(rdata.toString())
    }
    is_loading_file = false
  });
  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  cache_read_file(cold_storage_obj, `object_data/${file_name}.json`)
  return cold_storage_obj
}

async function fetch_objects_in_specific_files(object_ids, data_type, e5){
  const content_redistribution_object = {}
  if(object_ids.length == 0){
    data['data_indexes'][e5]['general_bucket_identifiers'][data_type].forEach(general_bucket_identifier => {
      if(content_redistribution_object[general_bucket_identifier] == null){
        content_redistribution_object[general_bucket_identifier] = []
      }
    });
  }
  else{
    object_ids.forEach(object_id => {
      const general_bucket_identifier = Math.floor(parseInt(object_id) / 100_000)
      if(content_redistribution_object[general_bucket_identifier] == null){
        content_redistribution_object[general_bucket_identifier] = []
      }
      content_redistribution_object[general_bucket_identifier].push(object_id)
    });
  }

  const general_bucket_identifiers = Object.keys(content_redistribution_object)
  const return_object = {}
  for(var g=0; g<general_bucket_identifiers.length; g++){
    const focused_general_bucket_identifier = general_bucket_identifiers[g]
    if(data['data_indexes'][e5]['general_bucket_identifiers'][data_type] != null && data['data_indexes'][e5]['general_bucket_identifiers'][data_type].includes(focused_general_bucket_identifier)){
      const cold_storage_obj = await fetch_object_file_by_bucket_identifier(focused_general_bucket_identifier, data_type, e5)
      if(object_ids.length == 0){
        Object.assign(return_object, cold_storage_obj)
      }else{
        content_redistribution_object[focused_general_bucket_identifier].forEach(object_id => {
          if(object_id == 3 || object_id == 5){
            return_object[object_id] = data['data_indexes'][e5]['created_token_data'][object_id]
          }
          else if(object_id == 2){
            return_object[object_id] = data['data_indexes'][e5]['created_contract_data'][object_id]
          }
          else{
            return_object[object_id] = cold_storage_obj[object_id]
          }
        });
      }
    }
  }
  if(object_ids.length == 0){
    if(data_type == 31/* 31(token_exchange) */){
      return_object[3] = data['data_indexes'][e5]['created_token_data'][3]
      return_object[5] = data['data_indexes'][e5]['created_token_data'][5]
    }
    else if(data_type == 30/* 30(contract_obj_id) */){
      return_object[2] = data['data_indexes'][e5]['created_contract_data'][2]
    }
  }
  return return_object
}









/* starts the loading of all the E5 event data if the app key is defined */
async function load_events_for_all_e5s(){
  // if(app_key == null || app_key == '') return;

  var e5s = data['e']
  for(var i=0; i<e5s.length; i++){
    try{
      await check_and_set_default_rpc(e5s[i])
      await check_for_reorgs(e5s[i])

      const start_load_function = async () => {
        e5_event_loading_status[e5s[i]] = true
        await set_up_listeners(e5s[i])
        e5_event_loading_status[e5s[i]] = false
      }
      if(e5_event_loading_status[e5s[i]] != true){
        await start_load_function()
      }
    }catch(e){
      log_error(e)
    }
  }
}

//internal
function manual_rewrite(){
  data['E25']['web3'] = ['https://etc.etcdesktop.com', 'https://etc.rivet.link', 'https://0xrpc.io/etc']
  data['E25']['url'] = 0
}

function manual_rewrite2(){
  data['E35']['web3'] = ['https://0xrpc.io/etc', 'https://rpc.etcmc.xyz', 'https://geth-at.etc-network.info']
  data['E35']['url'] = 0
}

async function check_and_set_default_rpc(e5){
  if(data[e5]['url'] == null){
    if(e5 == 'E25') manual_rewrite();
    return;
  } 
  // if(e5 == 'E35') manual_rewrite2();
  const web3_url = data[e5]['web3'][data[e5]['url']]
  const web3 = new Web3(web3_url);

  var blockNumber = 0
  try{
    blockNumber = await web3.eth.getBlockNumber()
  }
  catch(e){
    log_error('check_and_set_default_rpc', e)
  }
  if(blockNumber == null || blockNumber == 0){
    if(data[e5]['url'] < data[e5]['web3'].length - 1){
      data[e5]['url'] ++
      await check_and_set_default_rpc(e5)
    }else{
      if(data[e5]['url'].length > 1){
        data[e5]['url'] = 0
        await check_and_set_default_rpc(e5)
      }else{
        return;
      }
    }
  }else{
    return;
  }
}

async function check_for_reorgs(e5){
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  const current_block_number = parseInt(await web3.eth.getBlockNumber())
  if(current_block_number == 0) return;
  await new Promise(resolve => setTimeout(resolve, 2000))
  const current_block = await web3.eth.getBlock(current_block_number);
  await new Promise(resolve => setTimeout(resolve, 2000))
  const current_block_hash = current_block.hash == null ? '' : current_block.hash.toString()
  const current_block_time = parseInt(current_block.timestamp)
  if(data[e5]['block_hashes'] == null){
    data[e5]['block_hashes'] = {'e':[]}
    if(current_block_hash != '') {
      data[e5]['block_hashes'][current_block_number] = { 'hash': current_block_hash, 'timestamp':current_block_time }
      data[e5]['block_hashes']['e'].push(current_block_number)
    }
  }
  else if(data[e5]['block_hashes'] != null && current_block_number > 0){
    const last_block_pos = data[e5]['block_hashes']['e'].length - 1
    const last_block_number = data[e5]['block_hashes']['e'][last_block_pos]
    const last_block = await web3.eth.getBlock(last_block_number);
    await new Promise(resolve => setTimeout(resolve, 2000))
    const last_block_hash = last_block.hash == null ? '' : last_block.hash.toString()

    if(last_block_hash != '' && data[e5]['block_hashes'][last_block_number] != null && data[e5]['block_hashes'][last_block_number]['hash'] != last_block_hash){
      //there was a reorg, so find last matching block
      var last_matching_block = null
      var last_matching_block_time = null;
      var block_being_checked = last_block_pos - 1
      const blocks_to_delete = []
      
      while(last_matching_block == null && block_being_checked >= 0){
        const focused_block_number = data[e5]['block_hashes']['e'][block_being_checked]
        const block_being_chekced_block = await web3.eth.getBlock(focused_block_number);
        await new Promise(resolve => setTimeout(resolve, 2000))
        const block_being_chekced_block_hash = block_being_chekced_block.hash == null ? '' : block_being_chekced_block.hash.toString()
        
        if(data[e5]['block_hashes'][focused_block_number]['hash'] != block_being_chekced_block_hash){
          //hash doesnt match, move back to previously recorded hash
          blocks_to_delete.push(focused_block_number)
          block_being_checked --;
        }
        else{
          last_matching_block = focused_block_number
          last_matching_block_time = parseInt(block_being_chekced_block.timestamp)
        }
      }

      if(last_matching_block == null){
        last_matching_block = data[e5]['first_block']
        const first_block = await web3.eth.getBlock(last_matching_block)
        await new Promise(resolve => setTimeout(resolve, 2000))
        last_matching_block_time = parseInt(first_block.timestamp)
      }

      // if(blocks_to_delete > 53_000) return;

      blocks_to_delete.forEach(invalid_block_number => {
        delete data[e5]['block_hashes'][invalid_block_number]
      });
      data[e5]['block_hashes']['e'].splice(block_being_checked + 1);
      if(data[e5]['current_block'] != null){
        const keys = Object.keys(data[e5]['current_block'])
        keys.forEach(key => {
          data[e5]['current_block'][key] = last_matching_block
        });
      }
      await delete_all_events_after_specific_block(last_matching_block, last_matching_block_time, e5, current_block_number)
    }else{
      //record block hash normally
      if(current_block_hash != '') {
        data[e5]['block_hashes'][current_block_number] = { 'hash': current_block_hash, 'timestamp':current_block_time }
        data[e5]['block_hashes']['e'].push(current_block_number)
      }
    }
  }
}

async function perform_manual_resync(last_matching_block, e5){
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  const current_block_number = parseInt(await web3.eth.getBlockNumber())
  await new Promise(resolve => setTimeout(resolve, 2000))
  const first_block = await web3.eth.getBlock(last_matching_block)
  await new Promise(resolve => setTimeout(resolve, 2000))
  const last_matching_block_time = parseInt(first_block.timestamp)

  const last_block_pos = data[e5]['block_hashes']['e'].length - 1
  const last_block_number = data[e5]['block_hashes']['e'][last_block_pos]
  const difference = last_block_number - last_matching_block;
  if(difference < 1) return false;
  var block_being_checked = last_block_pos - difference;
  if(block_being_checked < 1) block_being_checked = 0;
  const blocks_to_delete = []

  for(var i=last_matching_block+1; i<=last_block_number; i++){
    blocks_to_delete.push(i)
  }

  blocks_to_delete.forEach(invalid_block_number => {
    delete data[e5]['block_hashes'][invalid_block_number]
  });
  data[e5]['block_hashes']['e'].splice(block_being_checked + 1);
  if(data[e5]['current_block'] != null){
    const keys = Object.keys(data[e5]['current_block'])
    keys.forEach(key => {
      data[e5]['current_block'][key] = last_matching_block
    });
  }
  await delete_all_events_after_specific_block(last_matching_block, last_matching_block_time, e5, current_block_number)

  return true;
}

async function delete_all_events_after_specific_block(block_number, last_matching_block_time, e5, current_block_number){
  log_error({stack: `Reorg detected in ${e5}! Rolling back node by ${current_block_number - block_number} blocks to ${block_number} validated on ${new Date(last_matching_block_time*1000)}.`})

  if(data[e5]['reorgs'] == null){
    data[e5]['reorgs'] = []
  }
  data[e5]['reorgs'].push({'last_valid_block':block_number, 'affected_blocks':(current_block_number - block_number), 'last_valid_block_timestamp':(last_matching_block_time*1000), 'now':Date.now()})

  for(var i=0; i<cold_storage_event_files.length; i++){
    const focused_file = cold_storage_event_files[i]
    if(parseInt(focused_file) > (last_matching_block_time * 1000)){
      const events_object = await fetch_entire_event_file_from_storage(focused_file)
      const updated_events_object = delete_all_invalid_event_entries(events_object, e5, block_number)
      await replace_event_file_after_edit(updated_events_object.events_object, focused_file)
      await start_delete_event_data_hashes(updated_events_object.deleted_events_object, last_matching_block_time)
    }
  }
  const updated_object_data = delete_all_invalid_event_entries(event_data, e5, block_number)
  await start_delete_event_data_hashes(updated_object_data.deleted_events_object, last_matching_block_time, e5)
  
  await remove_existing_updates_after_specific_block(e5, block_number)
  event_data = updated_object_data.events_object
}

function delete_all_invalid_event_entries(object, e5, block_number){
  const events_object = structuredClone(object)
  const deleted_events_object = {}
  Object.keys(events_object).forEach(focused_e5 => {
    if(focused_e5 == e5){
      Object.keys(events_object[focused_e5]).forEach(contract => {
        Object.keys(events_object[focused_e5][contract]).forEach(event_name => {
          events_object[focused_e5][contract][event_name].forEach((event_item, index) => {
            if(event_item.blockNumber != null && parseInt(event_item.blockNumber) > block_number){
              events_object[focused_e5][contract][event_name].splice(index, 1)
              if(deleted_events_object[contract] == null){
                deleted_events_object[contract] = {}
              }
              if(deleted_events_object[contract][event_name] == null){
                deleted_events_object[contract][event_name] = []
              }
              deleted_events_object[contract][event_name].push(event_item)
            }
          });
        });
      });
    }
  });

  return { events_object, deleted_events_object };
}

async function start_delete_event_data_hashes(deleted_events_object, last_matching_block_time, e5){
  const contracts = Object.keys(deleted_events_object)
  if(contracts.length > 0){
    for(var c=0; c<contracts.length; c++){
      const focused_contract = contracts[c]
      const event_names = Object.keys(deleted_events_object[focused_contract])
      for(var e=0; e<event_names.length; e++){
        const event_name = event_names[e]
        const deleted_events = deleted_events_object[focused_contract][event_name]
        await delete_invalid_entry_hashes(focused_contract, deleted_events, e5, event_name, last_matching_block_time)
      }
    }
  }
}

async function delete_invalid_entry_hashes(contract_name, events, e5, event_name, last_matching_block_time){
  if(events.length > 0){
    if(contract_name == 'E52' && event_name == 'e4'/* Data */){
      //new data events
      var ecids = []
      for(var i=0; i<events.length; i++){
        if(!ecids.includes(events[i].returnValues.p4/* string_data */)){
          ecids.push(events[i].returnValues.p4/* string_data */)
        }
      }
      await schedule_delete_hash_data(ecids)
      remove_ecids(ecids)
    }
    else if(contract_name == 'E52' && event_name == 'e5'/* Metadata */){
      //new metadata events
      var ecids = []
      var ecid_ids = []
      for(var i=0; i<events.length; i++){
        if(!ecids.includes(events[i].returnValues.p4/* metadata */)){
          ecids.push(events[i].returnValues.p4/* metadata */)
          ecid_ids.push(events[i].returnValues.p1/* target_obj_id */)
        }
      }
      await schedule_delete_hash_data(ecids)
      remove_ecids(ecids)
      await reverse_update_staged_hash_data(ecids, last_matching_block_time)
    }
    else if(contract_name == 'H52' && event_name == 'e5'/* Award */){
      //new award events
      var ecids = []
      for(var i=0; i<events.length; i++){
        if(!ecids.includes(events[i].returnValues.p4/* metadata */)){
          ecids.push(events[i].returnValues.p4/* metadata */)
        }
      }
      await schedule_delete_hash_data(ecids)
      remove_ecids(ecids)
    }
    if(contract_name == 'E5' && event_name == 'e1'/* MakeObject */){
      //record all the object types
      for(var i=0; i<events.length; i++){
        if(object_types[e5] == null){
          object_types[e5] = {}
        }
        delete object_types[e5][parseInt(events[i].returnValues.p1/* object_id */)];
      }
    }
  }
}

function remove_ecids(ecids){
  var count = 0
  ecids.forEach(ecid => {
    if(ecid.includes('.') || ecid.startsWith('Qm')){
      count++
    }
  });
  hash_count-=count
}

async function schedule_delete_hash_data(cids){
  return;
  // var included_cids = []
  // for(var i=0; i<cids.length; i++){
  //   var ecid_obj = get_ecid_obj(cids[i])
  //   if(!included_cids.includes(ecid_obj['cid'])){
  //     ecids.push(ecid_obj)
  //     included_cids.push(ecid_obj['cid'])
  //   }
  // }
  // data['scheduled_ecids_to_delete'] = data['scheduled_ecids_to_delete'].concat(included_cids)
  // if(data['is_ecid_delete_scheduled'] != true){
  //   setTimeout(delete_hash_data, 18*24*60*60*1000);
  //   data['is_ecid_delete_scheduled'] = true
  // }
}

async function delete_hash_data(){
  data['is_ecid_delete_scheduled'] = false
  const file_mapping = {}
  data['scheduled_ecids_to_delete'].forEach(cid => {
    if(cold_storage_hash_pointers[cid] != null){
      if(file_mapping[cold_storage_hash_pointers[cid]] == null){
        file_mapping[cold_storage_hash_pointers[cid]] = []
      }
      file_mapping[cold_storage_hash_pointers[cid]].push(cid)
    }else{
      if(hash_data[cid]!= null){
        delete_color_metric(hash_data[cid])
        delete hash_data[cid]
        delete_scheduled_entry_if_exists(cid)
      }
    }
  });

  const files_to_modify = Object.keys(file_mapping)
  if(files_to_modify.length > 0){
    for(var f=0; f<files_to_modify.length; f++){
      const file_name = files_to_modify[f]
      const file_object = await fetch_entire_data_file_from_storage(file_name)
      file_mapping[file_name].forEach(cid_entry => {
        if(file_object[cid_entry]!= null){
          delete_color_metric(file_object[cid_entry])
          delete file_object[cid_entry];
          delete_scheduled_entry_if_exists(cid_entry)
        }
      });
      await replace_data_file_after_edit(file_object, file_name)
    }
  }
}

function delete_scheduled_entry_if_exists(cid){
  if(data['scheduled_ecids_to_delete'].includes(cid)){
    const index = data['scheduled_ecids_to_delete'].indexOf(cid)
    if(index != -1){
      data['scheduled_ecids_to_delete'].splice(index, 1)
    }
  }
}

async function fetch_entire_data_file_from_storage(file){
  var is_loading_file = true
  var cold_storage_obj = {}
  const cached_cold_storage_obj = get_cache_file_if_any(`hash_data/${file}.json`)
  if(cached_cold_storage_obj != null){
    return cached_cold_storage_obj
  }
  fs.readFile(`hash_data/${file}.json`, (error, rdata) => {
    if (error) {
      console.error(error);
    }else{
      cold_storage_obj = JSON.parse(rdata.toString())
    }
    is_loading_file = false
  });
  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  cache_read_file(cold_storage_obj, `hash_data/${file}.json`)
  return cold_storage_obj
}

async function replace_data_file_after_edit(data_object, file_name){
  var is_loading_file = true
  const write_data = JSON.stringify(data_object, (_, v) => typeof v === 'bigint' ? v.toString() : v)
  var dir = './hash_data'
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
  }
  fs.writeFile(`hash_data/${file_name}.json`, write_data, (error) => {
    if (error) {
      console.log(error)
    }else{      
      console.log("hash_data replaced correctly");
    }
    is_loading_file = false
  });
  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  cache_read_file(data_object, `hash_data/${file_name}.json`)
}


function delete_color_metric(hash_data){
  var set_color = 'g'
  if(hash_data != null && isJsonObject(hash_data) == true && hash_data['tags'] != null && hash_data['tags']['color'] != null){
    set_color = hash_data['tags']['color']
  }
  try{
    if(data['color_metrics'][set_color] != null){
      data['color_metrics'][set_color]--;
    }
  }catch(e){
    console.log(e)
  }
}

async function replace_event_file_after_edit(events_object, file_name){
  var is_loading_file = true
  const write_data = JSON.stringify(events_object, (_, v) => typeof v === 'bigint' ? v.toString() : v)
  var dir = './event_data'
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
  }
  fs.writeFile(`event_data/${file_name}.json`, write_data, (error) => {
    if (error) {
      console.log(error)
    }else{      
      console.log("event_data replaced correctly");
    }
    is_loading_file = false
  });
  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  cache_read_file(events_object, `event_data/${file_name}.json`)
}

/* fetches the data stored in a event storage file */
async function fetch_entire_event_file_from_storage(file){
  var is_loading_file = true
  var cold_storage_obj = {}
  const cached_cold_storage_obj = get_cache_file_if_any(`event_data/${file}.json`)
  if(cached_cold_storage_obj != null){
    return cached_cold_storage_obj
  }
  fs.readFile(`event_data/${file}.json`, (error, rdata) => {
    if (error) {
      console.error(error);
    }else{
      cold_storage_obj = JSON.parse(rdata.toString())
    }
    is_loading_file = false
  });
  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  cache_read_file(cold_storage_obj, `event_data/${file}.json`)
  return cold_storage_obj
}








/* calculates and records the number of ipfs hashes that have been recorded */
function add_ecids(ecids){
  var count = 0
  ecids.forEach(ecid => {
    if(ecid.includes('.') || ecid.startsWith('Qm')){
      count++
    }
  });
  hash_count+=count
}

/* stages specified ecids and object ids into memory to track once loaded via ipfs */
function stage_ids_to_track(ecids, obj_ids, e5){
  ecids.forEach((ecid, index) => {
    staged_ecids[ecid] = { object_id: obj_ids[index], e5: e5 }
  });
}

/* loads the tags from the objects loaded in memory. */
function update_staged_hash_data(){
  // console.log('updating staged hash data...')
  for(const ecid in staged_ecids){
    if(staged_ecids.hasOwnProperty(ecid)){
      const ecid_obj = get_ecid_obj(ecid)
      const cid = ecid_obj['cid']
      const container_data = hash_data[cid]
      if(container_data != null){
        try{
          if(container_data['tags'] != null){
            // console.log('found an object with tags', container_data['tags'])
            for(const key in container_data['tags']){
              if(container_data['tags'].hasOwnProperty(key)){
                if(key != 'color'){
                  const index_values = container_data['tags'][key]['elements']
                  const item_type = container_data['tags'][key]['type']
                  const item_lan = container_data['tags'][key]['lan'] == null ? 'en' : container_data['tags'][key]['type']
                  const item_state = container_data['tags'][key]['state'] == null ? '0x' : container_data['tags'][key]['state']
                  const targeted_countries = container_data['tags'][key]['targeted_countries'] == null ? [] : container_data['tags'][key]['targeted_countries']

                  if(pointer_data[item_type] == null){
                    pointer_data[item_type] = []
                  }
                  const id = isNaN(staged_ecids[ecid]) ? staged_ecids[ecid].object_id : staged_ecids[ecid]
                  const e5 = isNaN(staged_ecids[ecid]) ? staged_ecids[ecid].e5 : 'E25'
                  pointer_data[item_type].push({'id':id, 'e5':e5, 'keys':index_values})
                  record_trend('uploads', index_values, item_lan, item_state, item_type, {})
                  if(targeted_countries.length > 0) record_objects_targeted_states_in_memory(id, targeted_countries, e5);
                  delete staged_ecids[ecid]
                }
              }
            }
          }else{
            delete staged_ecids[ecid]
          }
        }
        catch(e){
          log_error(e)
        }
      }
    }
  }
}

function record_objects_targeted_states_in_memory(object_id, targeted_countries, e5){
  // const focused_general_bucket_identifier = Math.floor(object_id / 100_000)
  if(data['object_targeted_states'] == null){
    data['object_targeted_states'] = {}
  }
  if(data['object_targeted_states'][e5] == null){
    data['object_targeted_states'][e5] = {}
  }

  data['object_targeted_states'][e5][object_id] = targeted_countries
}

function record_trend(type, keys, language, state, object_type, tag_type_mapping, value=1){
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const timestamp = now.getTime()
  keys.forEach((tag, index) => {
    if(upload_view_trends_data[timestamp] == null){
      upload_view_trends_data[timestamp] = {'uploads':{}, 'views':{} }
    }
    if(upload_view_trends_data[timestamp][type] == null){
      upload_view_trends_data[timestamp][type] = {}
    }
    if(upload_view_trends_data[timestamp][type][language] == null){
      upload_view_trends_data[timestamp][type][language] = {}
    }
    if(upload_view_trends_data[timestamp][type][language][tag] == null){
      upload_view_trends_data[timestamp][type][language][tag] = {}
    }
    if(upload_view_trends_data[timestamp][type][language][tag][state] == null){
      upload_view_trends_data[timestamp][type][language][tag][state] = {}
    }
    if(object_type == 0){
      const targeted_object_ids_to_update = tag_type_mapping[tag] || [];
      targeted_object_ids_to_update.forEach(object_e5_id => {
        const object_e5 = object_e5_id.split(':')[0]
        const object_id = object_e5_id.split(':')[1]
        const final_object_type = object_types[object_e5][object_id]
        if(upload_view_trends_data[timestamp][type][language][tag][state][final_object_type] == null){
          upload_view_trends_data[timestamp][type][language][tag][state][final_object_type] = { 'hits':0 }
        }
        upload_view_trends_data[timestamp][type][language][tag][state][final_object_type]['hits'] += value
      });
    }else{
      if(upload_view_trends_data[timestamp][type][language][tag][state][object_type] == null){
        upload_view_trends_data[timestamp][type][language][tag][state][object_type] = { 'hits':0 }
      }
      upload_view_trends_data[timestamp][type][language][tag][state][object_type]['hits'] += value
    }
    
  });
}

async function reverse_update_staged_hash_data(staged_ecids_to_remove, last_matching_block_time){
  // console.log('updating staged hash data...')
  for(const ecid in staged_ecids_to_remove){
    if(staged_ecids_to_remove.hasOwnProperty(ecid)){
      const ecid_obj = get_ecid_obj(ecid)
      const cid = ecid_obj['cid']
      const container_data = hash_data[cid]
      if(container_data != null){
        try{
          if(container_data['tags'] != null){
            // console.log('found an object with tags', container_data['tags'])
            for(const key in container_data['tags']){
              if(container_data['tags'].hasOwnProperty(key)){
                if(key != 'color'){
                  const index_values = container_data['tags'][key]['elements']
                  const item_type = container_data['tags'][key]['type']
                  const item_lan = container_data['tags'][key]['lan'] == null ? 'en' : container_data['tags'][key]['type']

                  if(pointer_data[item_type] != null){
                    const id = isNaN(staged_ecids_to_remove[ecid]) ? staged_ecids_to_remove[ecid].object_id : staged_ecids_to_remove[ecid]
                    const e5 = isNaN(staged_ecids_to_remove[ecid]) ? staged_ecids_to_remove[ecid].e5 : 'E25'

                    const index = pointer_data[item_type].findIndex(obj => (obj['id'] == id && obj['e5'] == e5));
                    if (index != -1) {
                      pointer_data[item_type].splice(index, 1); // remove 1 item at that index
                    }
                  }
                  await unrecord_trend('uploads', index_values, item_lan, last_matching_block_time)
                  if(staged_ecids[ecid] != null){
                    delete staged_ecids[ecid]
                  }
                }
              }
            }
          }
          else{
            if(staged_ecids[ecid] != null){
              delete staged_ecids[ecid]
            }
          }
        }
        catch(e){
          log_error(e)
        }
      }
    }
  }
}

async function unrecord_trend(type, keys, language, last_matching_block_time){
  const recorded_trends_data_files = data['cold_storage_trends_records'].filter(function (time) {
    return (parseInt(time) >= parseInt(last_matching_block_time))
  });

  if(recorded_trends_data_files.length > 0){
    for(var i=0; i<recorded_trends_data_files.length; i++){
      const focused_file = recorded_trends_data_files[i]
      const object = await read_file(focused_file, 'trends_stats_history')
      const updated_object = change_trends_object_file(type, keys, language, last_matching_block_time, object)
      await rewrite_entire_trend_file_in_storage(focused_file, updated_object)
    }
  }

  upload_view_trends_data = change_trends_object_file(type, keys, language, last_matching_block_time, upload_view_trends_data)
}

function change_trends_object_file(type, keys, language, last_matching_block_time, view_trends_data){
  const upload_view_trends_data_clone = structuredClone(view_trends_data)
  Object.keys(upload_view_trends_data_clone).forEach(timestamp => {
    if(timestamp > last_matching_block_time){
      if(upload_view_trends_data_clone[timestamp] != null && upload_view_trends_data_clone[timestamp][type] != null && upload_view_trends_data_clone[timestamp][type][language] != null){
        keys.forEach(tag => {
          if(upload_view_trends_data_clone[timestamp][type][language][tag] != null){
            const states = Object.keys(upload_view_trends_data_clone[timestamp][type][language][tag])
            states.forEach(state => {
              upload_view_trends_data_clone[timestamp][type][language][tag][state]['hits'] --;
            });
          }
        });
      }
    }
  });
  return upload_view_trends_data_clone
}

async function rewrite_entire_trend_file_in_storage(file_name, updated_object){
  var is_loading_file = true
  const write_data = JSON.stringify(updated_object, (_, v) => typeof v === 'bigint' ? v.toString() : v)
  var dir = './trends_stats_history'
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
  }
  fs.writeFile(`trends_stats_history/${file_name}.json`, write_data, (error) => {
    if (error) {
      console.log(error)
    }else{      
      console.log("trends_stats_history replaced correctly");
    }
    is_loading_file = false
  });
  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  cache_read_file(updated_object, `trends_stats_history/${file_name}.json`)
}




//-------------------------------------------------e-------------------------------------------


/* stores a back up of all the node's data in a file. */
async function store_back_up_of_data(){
  if(!data['e'].includes('E35')) return;
  var obj = {
    'data':data,
    'event_data':event_data, 
    'hash_data':hash_data,
    'object_types':object_types, 
    'cold_storage_hash_pointers':cold_storage_hash_pointers, 
    'cold_storage_event_files':cold_storage_event_files, 
    'pointer_data':pointer_data, 
    'hash_count': hash_count, 
    'load_count': load_count, 
    'app_key': app_key, 
    'staged_ecids':staged_ecids, 
    'beacon_chain_link': beacon_chain_link, 
    'failed_ecids':failed_ecids, 
    'file_data_steams':file_data_steams,
    'upload_view_trends_data':upload_view_trends_data,
    'socket_data':socket_data,
    'tag_price_index_values':tag_price_index_values,
    'recipient_account_transaction_records':recipient_account_transaction_records,
    'user_obligation_records':user_obligation_records,
    'entry_file_pointers':entry_file_pointers,
    'registered_notification_subscriptions':registered_notification_subscriptions,
    'userKeysMap':Object.fromEntries(userKeysMap),
    'current':current,
  }
  const write_data = (JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v));
  var success = true
  var backup_name = ''
  var isloading = true;
  const now = new Date(Date.now())
  var dir = './backup_data'
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
  }
  fs.writeFile(`backup_data/${now}.txt`, write_data, (error) => {
    if (error) {
      console.log(e)
      success =  false
    }else{
      console.log("data written correctly");
      backup_name = `${now}.txt`
    }

    isloading = false
  });

  while (isloading == true) {
    if (isloading == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }

  return {success: success, backup_name: backup_name}
}

/* restores backed up data of the node. */
async function restore_backed_up_data_from_storage(file_name, key, backup_key, should_restore_key){
  var name = file_name.endsWith('.txt') ? file_name : `${file_name}.txt`
  console.log(name);
  var success = true;
  var isloading = true;
  fs.readFile(`backup_data/${name}`, (error, dat) => {
    if (error) {
      console.log(error)
      success = false
      return success;
    }
    const decrypted_data = (dat.toString())
    // console.log('decrypted_data: ', decrypted_data)
    const obj = JSON.parse(decrypted_data);
    if(obj == dat){
      console.log('invalid back-up key supplied')
      success = false
    }else{
      Object.assign(data, obj['data']);
      event_data = obj['event_data']
      hash_data = obj['hash_data']
      object_types = obj['object_types']
      cold_storage_hash_pointers = obj['cold_storage_hash_pointers']
      cold_storage_event_files = obj['cold_storage_event_files']
      if(obj['pointer_data'] != null){
        pointer_data = obj['pointer_data']
      }
      if(obj['hash_count'] != null){
        // hash_count = obj['hash_count']
      }
      if(obj['load_count'] != null){
        load_count = obj['load_count']
      }
      if(obj['app_key'] != null){
        app_key = obj['app_key']
      }
      if(obj['staged_ecids'] != null){
        staged_ecids = obj['staged_ecids']
      }
      // if(obj['beacon_chain_link'] != null){
      //   beacon_chain_link = obj['beacon_chain_link']
      // }
      if(obj['failed_ecids'] != null){
        Object.assign(failed_ecids, obj['failed_ecids'])
      }
      if(obj['file_data_steams'] != null){
        Object.assign(file_data_steams, obj['file_data_steams'])
      }
      if(obj['upload_view_trends_data'] != null){
        Object.assign(upload_view_trends_data, obj['upload_view_trends_data'])
      }
      if(obj['socket_data'] != null){
        Object.assign(socket_data, obj['socket_data'])
      }
      if(obj['tag_price_index_values'] != null){
        Object.assign(tag_price_index_values, obj['tag_price_index_values'])
      }
      if(obj['recipient_account_transaction_records'] != null){
        Object.assign(recipient_account_transaction_records, obj['recipient_account_transaction_records'])
      }
      if(obj['user_obligation_records'] != null){
        Object.assign(user_obligation_records, obj['user_obligation_records'])
      }
      if(obj['entry_file_pointers'] != null){
        Object.assign(entry_file_pointers, obj['entry_file_pointers'])
      }
      if(obj['registered_notification_subscriptions'] != null){
        Object.assign(registered_notification_subscriptions, obj['registered_notification_subscriptions'])
      }
      if(obj['userKeysMap'] != null){
        userKeysMap = new Map(Object.entries(obj['userKeysMap']))
      }
      if(obj['current'] != null){
        current = obj['current']
      }
      
      console.log('successfully loaded back-up data')

      if(should_restore_key != null && should_restore_key == true){
        // data['key'] = backup_key
      }
    }
    isloading = false
  });

  while (isloading == true) {
    if (isloading == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  return success
}

/* filters objects by a specified set of tags */
async function search_for_object_ids_by_tags(tags, target_type, language, state){
  var all_objs = pointer_data[target_type] == null ? [] : pointer_data[target_type]
  if(target_type == 0){
    for(var p=17; p<=36; p++){
      var p_objs = pointer_data[p] == null ? [] : pointer_data[p]
      all_objs = all_objs.concat(p_objs)
    }
  }
  var filtered_objects = [];
  var processed_tags = tags.map(word => word.toString());
  const tag_type_mapping = {}
  filtered_objects = all_objs.filter(function (object) {
    var object_tags = object['keys']
    const containsAll = processed_tags.some(r=> object_tags.includes(r))
    if(containsAll == true){
      object_tags.forEach(tag => {
        if(tag_type_mapping[tag] == null){
          tag_type_mapping[tag] = []
        }
        const id = object['id']
        const e5 = object['e5'] == null ? 'E25' : object['e5']
        const e5_id = e5+':'+id
        if(!tag_type_mapping[tag].includes(e5_id)){
          tag_type_mapping[tag].push(e5_id)
        }
      });
    }
    return (containsAll)
  });
  var final_filtered_objects = []
  final_filtered_objects = filtered_objects.filter(function (object) {
    var object_tags = object['keys']
    const containsAll = processed_tags.every(element => {
      const includes = object_tags.includes(element);
      if(includes == true){
        if(tag_type_mapping[element] == null){
          tag_type_mapping[element] = []
        }
        const id = object['id']
        const e5 = object['e5'] == null ? 'E25' : object['e5']
        const e5_id = e5+':'+id
        if(!tag_type_mapping[element].includes(e5_id)){
          tag_type_mapping[element].push(e5_id)
        }
      }
      return includes
    });
    return (containsAll)
  });

  var ids = []
  final_filtered_objects.forEach(item => {
    const id = item['id']
    const e5 = item['e5'] == null ? 'E25' : item['e5']
    const e5_id = e5+':'+id
    if(!ids.includes(e5_id)){
      ids.push(e5_id)
    }
  });
  filtered_objects.forEach(item => {
    const id = item['id']
    const e5 = item['e5'] == null ? 'E25' : item['e5']
    const e5_id = e5+':'+id
    if(!ids.includes(e5_id)){
      ids.push(e5_id)
    }
  });

  record_trend('views', tags, language, state, target_type, tag_type_mapping)

  return ids;
}





/* returns the subscription payment information for a specified account */
async function get_subscription_payment_information(e5, signature_data, subscription, signature){
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  try{
    var original_address = await web3.eth.accounts.recover(signature_data.toString(), signature)
    const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, data[e5]['addresses'][0]);
    var accounts = await e5_contract.methods.f167([],[original_address], 2).call((error, result) => {});
    var address_account = accounts[0]

    const f5_contract = new web3.eth.Contract(F5_CONTRACT_ABI, data[e5]['addresses'][2]);
    var payments = await f5_contract.methods.f229([subscription], [[address_account]]).call((error, result) => {});
    var subscription_payment = payments[0][0]

    return {'account':address_account, 'address':original_address, 'expiry_time':subscription_payment, success: true}
  }catch(e){
    return {'account':0, 'address':'', 'expiry_time':0, success: false}
  }
}

/* returns the E5 contracts linked to the specified E5 from a specified E5 address */
async function get_e5_contracts_from_address(provider, e5_address, first_block){
  const web3 = new Web3(provider);
  try{
    const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, e5_address);
    var contract_addresses_events = await e5_contract.getPastEvents('e7', { fromBlock: first_block, toBlock: first_block+50 }, (error, events) => {})
    var contract_addresses = contract_addresses_events[0].returnValues.p5
    return contract_addresses
  }catch(e){
    console.log(e)
    return []
  }
}

/* tests if a supplied provider is a valid web3 provider */
async function test_provider(provider, e5, E5_address, first_block){
  try{
    const web3 = new Web3(provider);
    const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, E5_address);
    var contract_addresses_events = await e5_contract.getPastEvents('e7', { fromBlock: first_block, toBlock: first_block+50 }, (error, events) => {})

    if(contract_addresses_events instanceof Array && contract_addresses_events.length > 0){
      return true
    }
    return false
  }catch(e){
    console.log(e)
    return false
  }
}

/* tests if a supplied gateway is a valid gateway */
async function test_gateway(new_provider){
  var cid = 'bafkreigapfe43wknpmflvp234k7fuijmv4fxbyjaybhcgc37pscsschi4u'
  var my_gateway = `${new_provider}`
  var new_gateway =  my_gateway.replace('cid', cid)
  try {
    const response = await fetch(new_gateway);
    if (!response.ok) {
      console.log(response)
      throw new Error(`Failed to retrieve data from IPFS using nft storage. Status: ${response}`);
    }
    return true;
  } catch (error) {
    console.log('Error testing new gateway: ', error)
    return false;
  }
}




/* filters events for a specified E5 and event id, with various filters */
async function filter_events(requested_e5, requested_contract, requested_event_id, filter, from_filter){
  if(event_data[requested_e5] == null) return []
  // var focused_events = event_data[requested_e5][requested_contract][requested_event_id]
  var focused_events = await fetch_event_data_for_specific_e5(requested_e5, requested_contract, requested_event_id)
  const check_event = (eventt) => {
    var accepted = true
    for (const key in filter) {
      const is_array = filter[key].toString().startsWith('$$:')
      const filter_key = is_array == true ? filter[key].slice(3).split("|") : filter[key]
      if(is_array == true){
        const isString = (value) =>{
          return typeof value === 'string' || value instanceof String;
        }
        const hasPrefix = filter_key.some(item => isString(eventt['returnValues'][key]) && eventt['returnValues'][key].toString().startsWith(item));
        if(!filter_key.includes(eventt['returnValues'][key].toString()) && eventt['returnValues'][key] != filter_key && !hasPrefix){
          accepted = false
        }
      }else{
        if(eventt['returnValues'][key] != filter_key){
          accepted = false
        }
      }
    }

    if(from_filter != null && from_filter['p'] != null && from_filter['value'] != null){
      var from_filter_p = from_filter['p']
      var from_filter_value = from_filter['value']

      if(parseInt(eventt['returnValues'][from_filter_p]) < parseInt(from_filter_value)){
        //if the event time or block is less than required
        accepted = false
      }
    }
    return accepted
  }

  try{
    var filtered_events = focused_events.filter(check_event)
    return filtered_events
  }
  catch(e){
    console.log(e)
    return []
  }
  
  
}

/* stores all the ipfs data in files. */
function store_hashes_in_file_storage_if_memory_full(){
  update_staged_hash_data()
  var keys = Object.keys(hash_data)
  if(get_object_size_in_mbs(hash_data) > 5.3){
    //store all the data in a file
    const now = Date.now()
    const write_data = JSON.stringify(hash_data, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    var dir = './hash_data'
    if (!fs.existsSync(dir)){
      fs.mkdirSync(dir);
    }
    fs.writeFile(`hash_data/${now}.json`, write_data, (error) => {
      if (error) {
        log_error(error)
      }else{
        for(var i=0; i<keys.length; i++){
          cold_storage_hash_pointers[keys[i]] = now
        }
        hash_data = {}
        console.log("hashdata written correctly");
      }
    });
  }
}

/* fetches data stored in memory or file storage for specified ipfs hashes */
async function fetch_hashes_from_file_storage_or_memory(hashes){
  var hash_data_objects = {}
  var file_name_function_memory = {}
  var is_loading_file = false
  for(var i=0; i<hashes.length; i++){
    if(hash_data[hashes[i]] != null){
      hash_data_objects[hashes[i]] = hash_data[hashes[i]]
    }
    else if(cold_storage_hash_pointers[hashes[i]]!= null){
      //try fetching it from storage
      var file_name = cold_storage_hash_pointers[hashes[i]]

      if(file_name_function_memory[file_name] != null){
        var cold_storage_obj = file_name_function_memory[file_name]
        hash_data_objects[hashes[i]] = cold_storage_obj[hashes[i]]
      }else{
        const cached_cold_storage_obj = get_cache_file_if_any(`hash_data/${file_name}.json`)
        if(cached_cold_storage_obj != null){
          hash_data_objects[hashes[i]] = cached_cold_storage_obj[hashes[i]]
          if(get_object_size_in_mbs(file_name_function_memory) < 100){
            file_name_function_memory[file_name] = (cached_cold_storage_obj)
          }
          continue;
        }
        is_loading_file = true
        fs.readFile(`hash_data/${file_name}.json`, (error, rdata) => {
          if (error) {
            console.error(error);
          }else{
            var cold_storage_obj = JSON.parse(rdata.toString())
            cache_read_file(cold_storage_obj, `hash_data/${file_name}.json`)
            hash_data_objects[hashes[i]] = cold_storage_obj[hashes[i]]
            if(get_object_size_in_mbs(file_name_function_memory) < 100){
              file_name_function_memory[file_name] = cold_storage_obj
            }
          }
          is_loading_file = false
        });
        while (is_loading_file == true) {
          if (is_loading_file == false) break
          await new Promise(resolve => setTimeout(resolve, 700))
        }
      }
    }
  }

  // console.log('hash_data_objects: ', hash_data_objects)
  return hash_data_objects
}

/* returns the amount of storage space available */
async function get_maximum_available_disk_space(){
  try {
    const path = get_default_partition_name()
    const diskSpace = await checkDiskSpace(path);
    const free_space = Math.round(diskSpace.free / (1024 * 1024))
    const total = Math.round(diskSpace.size / (1024 * 1024))
    return {free: free_space, total: total}
  } catch (error) {
    console.log("Error fetching disk space:", error);
    return {free: 0, total: 0}
  }
}

/* returns the default partition name based on the os version thats in use */
function get_default_partition_name(){
  const platform = os.platform();
  if (platform === "win32") {
    return 'C:'
  }
  else {
    return '/'
  }
}

function round_down(number, round_down_value){
  var n = (Math.floor(number / round_down_value)) * round_down_value
  return n
}

async function get_round_down_value(web3, blockNumber){
  try{
    const currentBlock = await web3.eth.getBlock(blockNumber - 1);
    const previousBlock = await web3.eth.getBlock(blockNumber - 2);
    const miningTime = Number(currentBlock.timestamp - previousBlock.timestamp);
    return Math.round(1 / (miningTime / 12000))
  }
  catch(e){
    console.log(e)
    return 10
  }
}

/* returns an accounts available storage in megabytes from their signature */
async function fetch_accounts_available_storage(signature_data, signature, e5){
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  try{
    // var current_block_number = Number(await web3.eth.getBlockNumber())
    // var round_down_value = await get_round_down_value(web3, (current_block_number))
    // var round_down_block = round_down(current_block_number, round_down_value)
    // var current_block = await web3.eth.getBlock(round_down_block);
    // var block_hash = current_block.hash
    // if(block_hash.toString() !== signature_data.toString()){
    //   console.log('block hash generated and signature received do not match')
    //   return { available_space: 0.0, account: 0 }
    // } 

    var original_address = await web3.eth.accounts.recover(signature_data.toString(), signature)
    const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, data[e5]['addresses'][0]);
    var accounts = await e5_contract.methods.f167([],[original_address], 2).call((error, result) => {});
    var address_account = accounts[0]
    const e5_address_account = e5+':'+address_account

    var payment_data = data['storage_data'][e5_address_account]
    if(payment_data == null){
      if(data['free_default_storage'] != 0 && address_account != 0 && data['free_default_storage_addresses'][original_address] == null){
        const balance = await web3.eth.getBalance(original_address)
        const required_balance = bigInt(data['target_minimum_balance_amounts'][e5]) || bigInt(1)
        if(!bigInt(balance).isZero() && bigInt(balance).greaterOrEquals(required_balance)){
          data['storage_data'][e5_address_account] = {'files':0, 'acquired_space':parseFloat(data['free_default_storage']), 'utilized_space':0.0};
          data['free_default_storage_addresses'][original_address] = true

          payment_data = data['storage_data'][e5_address_account]
          return { available_space: (payment_data['acquired_space'] - payment_data['utilized_space']), account: e5_address_account }
        }
        else{
          return { available_space: 0.0, account: e5_address_account };
        }
      }
      return { available_space: 0.0, account: e5_address_account };
    } 
    return { available_space: (payment_data['acquired_space'] - payment_data['utilized_space']), account: e5_address_account }
  }catch(e){
    return { available_space: 0.0, account: e5+':'+0, }
  }
}

/* checks for new storage payments and updates how much storage space their account has in the node */
function start_update_storage_payment_information(){
  const e5_keys = Object.keys(data['target_storage_recipient_accounts'])
  if(!isNaN(data['last_checked_storage_block'])){
    data['last_checked_storage_block'] = {}
  }
  e5_keys.forEach(e5_key => {
    const target_storage_purchase_recipient_account = data['target_storage_recipient_accounts'][e5_key]
    if(data['last_checked_storage_block'][e5_key] == null){
      data['last_checked_storage_block'][e5_key] = 0
    }
    update_storage_payment_information(e5_key, target_storage_purchase_recipient_account)
  });
}

async function update_storage_payment_information(e5, target_storage_purchase_recipient_account){
  const storage_boot_time = parseInt(data['storage_boot_time'])
  var last_checked_storage_block = data['last_checked_storage_block'][e5]
  
  var from_filter = {'p':'p6'/* block_number */, 'value': last_checked_storage_block}
  var events = await filter_events(e5, 'H52', 'e1'/* transfer */, {p3/* receiver */:target_storage_purchase_recipient_account}, from_filter)

  var purchase_events = await filter_events(e5, 'E52', 'e4'/* data */, {p1/* target_id */:23, p5/* int_data */: target_storage_purchase_recipient_account}, {})

  const check_event = (eventt) => {
    return (parseInt(eventt.returnValues.p5/* timestamp */) > parseInt(storage_boot_time))
  }

  const check_purchase_event = (eventt) => {
    return (parseInt(eventt.returnValues.p6/* timestamp */) > parseInt(storage_boot_time))
  }

  events = events.filter(check_event)
  purchase_events = purchase_events.filter(check_purchase_event)


  if(events.length > 0){
    //the tracked account received some payments
    var payment_data = {}
    for(var i=0; i<events.length; i++){
      var event = events[i]
      var exchange_id = event.returnValues.p1.toString()/* exchange_id */
      var amount = event.returnValues.p4/* amount */
      var depth = event.returnValues.p7/* depth */
      var event_block = event.returnValues.p6/* block_number */

      const individual_block_filter = (eventt) => {
        return parseInt(eventt.returnValues.p7/* block_number */) == parseInt(event_block)
      }

      var data_events = purchase_events.filter(individual_block_filter)
      
      if(data_events.length > 0){
        var data_event = data_events[0]
        if(data_event.returnValues.p4/* string_data */ == 'storage'){
          var sized_amount = get_actual_number(amount.toString().toLocaleString('fullwide', {useGrouping:false}), depth.toString().toLocaleString('fullwide', {useGrouping:false}))
          const sender = e5+':'+event.returnValues.p2.toString()/* sender */

          if(payment_data[sender] == null) payment_data[sender] = {}
          if(payment_data[sender][exchange_id] == null) payment_data[sender][exchange_id] = bigInt(0)
          payment_data[sender][exchange_id] = bigInt(payment_data[sender][exchange_id]).plus(sized_amount)
          // console.log(`added ${sized_amount} for exchange: ${exchange_id} for sender: ${sender}`)
        }else{
          // console.log('event string not `storage`')
        }
      }
      else{
        // console.log('no purchase events recorded')
      }
      
    }

    var price_per_megabyte = data['price_per_megabyte'][e5]
    var accounts_space_units = {}
    for (const account_payment in payment_data) {
      var final_space_units = -1
      for(var p=0; p<price_per_megabyte.length; p++){
        var exchange = price_per_megabyte[p]['exchange']
        var amount = bigInt(price_per_megabyte[p]['amount'])

        var paid_amount_for_exchange = payment_data[account_payment][exchange]
        var final_amount = bigInt(amount).equals(0) ? bigInt(1) : bigInt(amount)
        var space_units_acquired = bigInt(paid_amount_for_exchange).divide(final_amount)
        
        if(final_space_units > space_units_acquired || final_space_units == -1){
          final_space_units = space_units_acquired
          // console.log(`space unit of ${space_units_acquired} set`)
        }else{
          // console.log(`space unit of ${space_units_acquired} not set`)
        }
      }
      if(final_space_units > 0){
        accounts_space_units[account_payment] = final_space_units
        // console.log(`final space units of ${final_space_units} set to account ${account_payment}`)
      }
    }

    for (const account in accounts_space_units) {
      var acquired_space = accounts_space_units[account] * data['target_storage_space_unit_denomination_multiplier']
      if(acquired_space > data['max_buyable_capacity']){
        acquired_space = data['max_buyable_capacity']
      }
      if(data['storage_data'][account] == null){
        data['storage_data'][account] = {'files':0, 'acquired_space':parseFloat(acquired_space), 'utilized_space':0.0,}
      }else{
        data['storage_data'][account]['acquired_space'] = parseFloat(data['storage_data'][account]['acquired_space']+acquired_space)
      }

      record_trend('storage', ['storage_acquisition'], 'en', '0x', 1, {}, parseFloat(acquired_space))
      // console.log(`updated storage space for account ${account} to ${data['storage_data'][account]['acquired_space']} mbs`)
    }
  }
  
  data['last_checked_storage_block'][e5] = (data[e5]['current_block']['H52'+'e1'])
}

/* returns a big int value from a number and its specified depth */
function get_actual_number(number, depth){
  var p = (bigInt(depth).times(72)).toString().toLocaleString('fullwide', {useGrouping:false})
  var depth_vaule = bigInt(('1e'+p))
  return (bigInt(number).times(depth_vaule)).toString().toLocaleString('fullwide', {useGrouping:false})
}


function start_update_storage_renewal_payment_information(){
  const current_month = new Date().getMonth()
  if(current_month > 5){
    return;
  }

  const e5_keys = Object.keys(data['target_storage_recipient_accounts'])
  e5_keys.forEach(e5_key => {
    const target_storage_purchase_recipient_account = data['target_storage_recipient_accounts'][e5_key]
    if(data['last_checked_storage_renewal_block'][e5_key] == null){
      data['last_checked_storage_renewal_block'][e5_key] = 0
    }
    update_storage_renewal_payment_information(e5_key, target_storage_purchase_recipient_account)
  });
}

async function update_storage_renewal_payment_information(e5, target_storage_purchase_recipient_account){
  const storage_boot_time = parseInt(data['storage_boot_time'])
  var last_checked_storage_block = data['last_checked_storage_renewal_block'][e5]
  
  var from_filter = {'p':'p6'/* block_number */, 'value': last_checked_storage_block}
  var events = await filter_events(e5, 'H52', 'e1'/* transfer */, {p3/* receiver */:target_storage_purchase_recipient_account}, from_filter)

  var purchase_events = await filter_events(e5, 'E52', 'e4'/* data */, {p1/* target_id */:29, p5/* int_data */: target_storage_purchase_recipient_account}, {})

  const check_event = (eventt) => {
    return (parseInt(eventt.returnValues.p5/* timestamp */) > parseInt(storage_boot_time))
  }

  const check_purchase_event = (eventt) => {
    return (parseInt(eventt.returnValues.p6/* timestamp */) > parseInt(storage_boot_time))
  }

  events = events.filter(check_event)
  purchase_events = purchase_events.filter(check_purchase_event)

  if(events.length > 0){
    //the tracked account received some payments
    var payment_data = {}
    for(var i=0; i<events.length; i++){
      var event = events[i]
      var exchange_id = event.returnValues.p1.toString()/* exchange_id */
      var amount = event.returnValues.p4/* amount */
      var depth = event.returnValues.p7/* depth */
      var event_block = event.returnValues.p6/* block_number */

      const individual_block_filter = (eventt) => {
        return parseInt(eventt.returnValues.p7/* block_number */) == parseInt(event_block)
      }

      var data_events = purchase_events.filter(individual_block_filter)
      
      if(data_events.length > 0){
        var data_event = data_events[0]
        if(data_event.returnValues.p4/* string_data */ == 'renewal'){
          var sized_amount = get_actual_number(amount.toString().toLocaleString('fullwide', {useGrouping:false}), depth.toString().toLocaleString('fullwide', {useGrouping:false}))
          const sender = e5+':'+event.returnValues.p2.toString()/* sender */

          if(payment_data[sender] == null) payment_data[sender] = {}
          if(payment_data[sender][exchange_id] == null) payment_data[sender][exchange_id] = bigInt(0)
          payment_data[sender][exchange_id] = bigInt(payment_data[sender][exchange_id]).plus(sized_amount)
          // console.log(`added ${sized_amount} for exchange: ${exchange_id} for sender: ${sender}`)
        }else{
          // console.log('event string not `storage`')
        }
      }
      else{
        // console.log('no purchase events recorded')
      }
      
    }

    var price_per_megabyte = data['price_per_megabyte'][e5]
    var accounts_space_units = {}
    for (const account_payment in payment_data) {
      var final_space_units = -1
      for(var p=0; p<price_per_megabyte.length; p++){
        var exchange = price_per_megabyte[p]['exchange']
        var amount = bigInt(price_per_megabyte[p]['amount'])

        var paid_amount_for_exchange = payment_data[account_payment][exchange]
        var final_amount = bigInt(amount).equals(0) ? bigInt(1) : bigInt(amount)
        var space_units_acquired = bigInt(paid_amount_for_exchange).divide(final_amount)
        
        if(final_space_units > space_units_acquired || final_space_units == -1){
          final_space_units = space_units_acquired
          // console.log(`space unit of ${space_units_acquired} set`)
        }else{
          // console.log(`space unit of ${space_units_acquired} not set`)
        }
      }
      if(final_space_units > 0){
        accounts_space_units[account_payment] = final_space_units
        // console.log(`final space units of ${final_space_units} set to account ${account_payment}`)
      }
    }
    const startOfYear = new Date(new Date().getFullYear(), 0, 1).getTime()
    const startOfLastYear = new Date(new Date().getFullYear()-1, 0, 1).getTime()
    const last_year = new Date().getFullYear() - 1
    for (const account in accounts_space_units) {
      var acquired_space = accounts_space_units[account] * data['target_storage_space_unit_denomination_multiplier']
      if(data['storage_data'][account] != null){
        var total_space_to_be_paid_for = 0
        const files = []
        if(data['storage_data'][account]['uploaded_files'] != null && data['storage_data'][account]['uploaded_files'].length > 0){
          for(var f=0; f<data['storage_data'][account]['uploaded_files'].length; f++){
            const file = data['storage_data'][account]['uploaded_files'][f]
            const file_size = data['uploaded_files_data'][file]['size']/* size expressed in megabytes */
            const files_years_stream_count = await fetch_files_year_streaming_totals(file, startOfYear-1)
            const file_upload_time = data['uploaded_files_data'][file]['time']
            const is_file_deleted = data['uploaded_files_data'][file]['deleted']
            var multiplier = 1
            if(file_upload_time < startOfYear && is_file_deleted != true){
              if(time > startOfLastYear){
                const difference = file_upload_time - startOfLastYear
                multiplier = 1 - (difference / 31556952000)
              }
              total_space_to_be_paid_for += (file_size * multiplier)
              files.push(file)
              if(data['target_storage_streaming_multiplier'] != 0 && !bigInt(files_years_stream_count).isZero()){
                total_space_to_be_paid_for += (files_years_stream_count / 
                  (file_size * data['target_storage_streaming_multiplier'] * 1024 * 1024))
              }
            }
          }
        }
        if(acquired_space >= total_space_to_be_paid_for){
          files.forEach(file => {
            if(data['uploaded_files_data'][file]['renewals'] == null){
              data['uploaded_files_data'][file]['renewals'] = []
            }
            if(!data['uploaded_files_data'][file]['renewals'].includes(last_year)){
              data['uploaded_files_data'][file]['renewals'].push(last_year)
            }
          });
          record_trend('storage', ['storage_renewal'], 'en', '0x', 1, {}, parseFloat(acquired_space))
        }
      }
    }
  }
  
  data['last_checked_storage_renewal_block'][e5] = (data[e5]['current_block']['H52'+'e1'])
}

async function fetch_files_year_streaming_totals(file, end_time){
  const streams_data = await get_data_streams_for_files([file])
  const focused_files_data = streams_data[file]
  const start_time = end_time - 31_556_952_000/* year in milliseconds */
  var focused_files_streaming_totals = bigInt(0)
  Object.keys(focused_files_data).forEach(stream_time => {
    if(stream_time >= start_time && stream_time < end_time){
      focused_files_streaming_totals = bigInt(focused_files_streaming_totals).plus(focused_files_data[stream_time])
    }
  });
  return focused_files_streaming_totals
}





/* returns an array of binaries from their respective file base64encoded datas */
function get_file_binaries(audio_file_datas){
  var binary_array = []
  for(var i=0; i<audio_file_datas.length; i++){
    var dataURL = audio_file_datas[i]
    const base64Data = dataURL.split(",")[1];
    const binaryData = Buffer.from(base64Data, "base64");
    binary_array.push(binaryData)
  }
  return binary_array
}

/* returns the total storage space set to be taken up by an array of binaries in megabytes */
function get_length_of_binary_files_in_mbs(binary_array){
  var length = 0
  for(var i=0; i<binary_array.length; i++){
    length += binary_array[i].length
  }

  return length / (1024 * 1024)
}

/* stores multiple binary files in file storage */
async function store_files_in_storage(binaries, file_types, file_datas){
  var file_names = []
  var successful = true;
  for(var i=0; i<binaries.length; i++){
    var binaryData = binaries[i]
    var file_name = await generate_hash(file_datas[i])
    
    var dir = './storage_data'
    if (!fs.existsSync(dir)){
      fs.mkdirSync(dir);
    }
    var isloading = true;
    fs.writeFile(`storage_data/${file_name}.${file_types[i]}`, binaryData, (error) => {
      if (error) {
        console.log(e)
        successful = false
      }else{
        console.log("data written correctly");
        file_names.push(file_name)
      }
      isloading = false
    });

    while (isloading == true) {
      if (isloading == false) break
      await new Promise(resolve => setTimeout(resolve, 700))
    }
    
    if(successful == false){
      return null
    }
  }
  return file_names;
}





/* returns the mimetype for a specified set of file extensions */
function get_final_content_type(content_type){
  if(content_type == 'lrc'){
    return 'text/plain'
  }
  else if(content_type == 'vtt'){
    return 'text/vtt'
  }
  return mime.lookup(content_type)
}

/* formats a number by adding commas every three digits */
function number_with_commas(x) {
    if(x == null) x = '';
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/* returns the timestamp as by a specified blockchain */
async function get_e5_chain_time(e5){
  var provider = data[e5]['url'] == null ? data[e5]['web3'] : data[e5]['web3'][data[e5]['url']]
  var E5_address = data[e5]['addresses'][0]
  const web3 = new Web3(provider);
  try{
    const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, E5_address);
    var chain_time = await e5_contract.methods.f147(2/* get_block_timestamp */).call((error, result) => {});
    return chain_time
  }catch(e){
    console.log(e)
    return (Date.now()/1000)
  }
  
}





/* generates a SHA-256 hash of a specified data string. */
async function generate_hash(data) {
  /* try not to change this please. */
  // Encode the data as a Uint8Array
  const encoder = new TextEncoder();
  const encodedData = encoder.encode(data);

  // Generate the hash using the SubtleCrypto API
  const hashBuffer = await crypto.subtle.digest('SHA-256', encodedData);

  // Convert the hash to a hexadecimal string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(byte => byte.toString(16).padStart(2, '0')).join('');

  return hashHex.substring(0, 64);
}

function get_length_of_string_files_in_mbs(string_array){
  var length = 0

  for(var i=0; i<string_array.length; i++){
    var object_string_length = lengthInUtf8Bytes(string_array[i])
    length += object_string_length
  }

  return length / (1024 * 1024)
}

function lengthInUtf8Bytes(str) {
  var m = encodeURIComponent(str).match(/%[89ABab]/g);
  return str.length + (m ? m.length : 0);
}





async function store_objects_in_node(file_datas){
  var file_names = []
  for(var i=0; i<file_datas.length; i++){
    var object_string = file_datas[i]
    var file_name = await generate_hash(object_string)
    hash_data[file_name] = JSON.parse(object_string)
    try{
      update_color_metric(JSON.parse(object_string))
      load_count++
    }catch(e){
      log_error(e)
    }
    file_names.push(file_name)
  }

  return file_names
}

function is_all_file_type_ok(file_types){
  var ok = true
  var accepted = ['vtt', 'lrc']
  file_types.forEach(file_type => {
    if((mime.lookup(file_type) == null || mime.lookup(file_type) == false) && !accepted.includes(file_type)){
      ok = false
    }
  });
  return ok
}

async function load_nitro_links(e5){
  var nitro_link_registry = await filter_events(e5, 'E52', 'e4', {p3/* context */:400}, {})
  var registered_nitro_links = {}
  var registered_nitro_links_authors = {}
  nitro_link_registry.forEach(event => {
    var id = event.returnValues.p1/* target_id */
    var object_data = event.returnValues.p4/* string_data */
    var author = event.returnValues.p2/* sender_acc_id */
    if(registered_nitro_links[(id+e5)] != null){
      if(author.toString() == registered_nitro_links_authors[(id+e5)].toString()){
        //link was reset by author
        registered_nitro_links[(id+e5)] = object_data
      }
    }else{
      registered_nitro_links[(id+e5)] = object_data
      registered_nitro_links_authors[(id+e5)] = author
    }
  });
  data['nitro_link_data'][e5] = registered_nitro_links
}




/* returns the url-link for a specified nitro object */
function get_nitro_link_from_e5_id(e5_id){
  var all_nitro_pointer_mappings = get_all_sorted_objects_mappings(data['nitro_link_data'])
  return all_nitro_pointer_mappings[e5_id]
}

/* combines all the mappings for each E5 into one object */
function get_all_sorted_objects_mappings(object){
  var all_objects = {}
  for(var i=0; i<data['e'].length; i++){
      var e5 = data['e'][i]
      var e5_objects = object[e5]
      var all_objects_clone = structuredClone(all_objects)
      all_objects = { ...all_objects_clone, ...e5_objects}
  }

  return all_objects
}


/* automatically restore the node to the most recent backup */
const backupp = ''/* 'Fri Sep 11 2026 17:06:08 GMT+0000 (Coordinated Universal Time).txt' */
function get_list_of_server_files_and_auto_backup(){
  var dir = './backup_data/'
  var files = fs.existsSync(dir) ? fs.readdirSync(dir) : []
  if(files.length == 0) return
  var int_dates = []
  var int_string_date_obj = {}
  files.forEach(filename => {
    var string_date = filename.replaceAll('.txt', '')
    var date_in_mills = Date.parse(string_date)
    if(Date.now() - date_in_mills > (1000*60*60*24*7) /* || (backupp != '' && backupp != filename) */){
      //file is old and should be deleted
      delete_backup_file(filename)
    }else{
      int_dates.push(date_in_mills)
      int_string_date_obj[date_in_mills] = filename
    }
  });

  var largest = Math.max.apply(Math, int_dates);
  var most_recent_backup = backupp != '' ? backupp : int_string_date_obj[largest]
  restore_backed_up_data_from_storage(most_recent_backup, '', '', false)
}

function delete_backup_file(file_name){
  var dir = `./backup_data/${file_name}`
  fs.unlink(dir, (err) => {
    if (err) {
      console.error('Failed to delete file:', err);
    } else {
      console.log('File deleted successfully.');
    }
  });
}

function delete_old_backup_files(){
  var dir = './backup_data/'
  var files = fs.existsSync(dir) ? fs.readdirSync(dir) : []
  if(files.length == 0) return
  //Fri Jan 10 2025 20:57:42 GMT+0000 (Coordinated Universal Time).txt
  files.forEach(filename => {
    var string_date = filename.replaceAll('.txt', '')
    var date_in_mills = Date.parse(string_date)
    if(Date.now() - date_in_mills > (1000*60*60*24*7)){
      //file is old and should be deleted
      delete_backup_file(filename)
    }
  });
}




/* checks if the event_data object is large enough to back up in storage and backs up if so */
function backup_event_data_if_large_enough(){
  if(get_object_size_in_mbs(event_data) > 5.3){
    //store all the data in a file
    const now = Date.now()
    const write_data = JSON.stringify(event_data, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    var dir = './event_data'
    if (!fs.existsSync(dir)){
      fs.mkdirSync(dir);
    }
    fs.writeFile(`event_data/${now}.json`, write_data, (error) => {
      if (error) {
        console.log(error)
      }else{
        cold_storage_event_files.push(now)
        const keys = Object.keys(event_data)
        for(var i=0; i<keys.length; i++){
          var e5 = keys[i]
          add_new_e5_to_event_data(e5)
        }
        console.log("event_data written correctly");
      }
    });
  }
}

/* fetches the data stored in storage for a specifid e5, contract and event_name */
async function fetch_event_data_for_specific_e5(e5, contract, event_name){
  var memory_data = event_data[e5] == null ? [] : event_data[e5][contract][event_name]
  var final_data = []
  for(var i=0; i<cold_storage_event_files.length; i++){
    var object_data = await fetch_event_file_from_storage(cold_storage_event_files[i], e5, contract, event_name)
    final_data = final_data.concat(object_data)
  }
  final_data = final_data.concat(memory_data)
  return final_data
}

/* fetches the data stored in a event storage file */
async function fetch_event_file_from_storage(file, e5, contract, event_name){
  var is_loading_file = true
  var cold_storage_obj = {}
  const cached_cold_storage_obj = get_cache_file_if_any(`event_data/${file}.json`)
  if(cached_cold_storage_obj != null){
    if(cold_storage_obj[e5] != null){
      if(cold_storage_obj[e5][contract] != null){
        if(cold_storage_obj[e5][contract][event_name] != null){
          return cold_storage_obj[e5][contract][event_name] 
        }
      }
    }
  }
  fs.readFile(`event_data/${file}.json`, (error, rdata) => {
    if (error) {
      console.error(error);
    }else{
      cold_storage_obj = JSON.parse(rdata.toString())
    }
    is_loading_file = false
  });
  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  cache_read_file(cold_storage_obj, `event_data/${file}.json`)
  if(cold_storage_obj[e5] != null){
    if(cold_storage_obj[e5][contract] != null){
      if(cold_storage_obj[e5][contract][event_name] != null){
        return cold_storage_obj[e5][contract][event_name] 
     }
    }
  }
  return []
}

/* returns the size of an object in megabytes */
function get_object_size_in_mbs(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)).length;
  return (bytes / (1024 * 1024)).toFixed(2); // Convert bytes to MB
}





function attempt_loading_failed_ecids(){
  reload_failed_infura_data(failed_ecids['in'])
  reload_failed_nft_data(failed_ecids['nf'])
  reload_failed_ni_data(failed_ecids['ni'])
  reload_failed_ar_data(failed_ecids['ar'])
}

async function reload_failed_infura_data(cids){
  for(var i=0; i<cids.length; i++){
    await fetch_object_data_from_infura(cids[i], 0)
    await new Promise(resolve => setTimeout(resolve, 6000))
  }
}

async function reload_failed_nft_data(cids){
  for(var i=0; i<cids.length; i++){
    await fetch_objects_data_from_nft_storage(cids[i], 0)
    await new Promise(resolve => setTimeout(resolve, 6000))
  }
}

async function reload_failed_ni_data(cids){
  for(var i=0; i<cids.length; i++){
    await fetch_data_from_nitro(cids[i], 0)
    await new Promise(resolve => setTimeout(resolve, 6000))
  }
}

async function reload_failed_ar_data(cids){
  for(var i=0; i<cids.length; i++){
    await fetch_data_from_arweave(cids[i], 0)
    await new Promise(resolve => setTimeout(resolve, 6000))
  }
}




/* returns all the iTransfer data given a specified identifier */
async function get_iTransfer_data(identifier, account, recipient, requested_e5, type){
  /* type 1: iTransfer, type 2: Bill */
  const used_identifier = hash_my_data(identifier)
  var itransfer_event_params = []
  var transfer_event_params = []
  if(account != ''){
    itransfer_event_params = await filter_events(requested_e5, 'H52', 'e5', {p4/* metadata */: used_identifier,p2/* awward_receiver */: recipient, p1/* awward_sender */:account, p3/* awward_context */: type}, null)

    transfer_event_params =  await filter_events(requested_e5, 'H52', 'e1', {p3/* receiver */: recipient, p2/* sender */:account}, null)
  }else{
    itransfer_event_params = await filter_events(requested_e5, 'H52', 'e5', {p4/* metadata */: used_identifier,p2/* awward_receiver */: recipient, p3/* awward_context */: type}, null)

    transfer_event_params =  await filter_events(requested_e5, 'H52', 'e1', {p3/* receiver */: recipient}, null)
  }

  itransfer_event_params = itransfer_event_params.reverse()
  transfer_event_params = transfer_event_params.reverse()

  var iTransfer_objects = {}
  itransfer_event_params.forEach(event => {
    var block = event.returnValues.p6/* block_number */
    var transfers_for_block = grouped_transfers_by_block[block]
    if(iTransfer_objects[block] == null){
      iTransfer_objects[block] = {}
    }
    transfers_for_block.forEach(transfer => {
      var transfer_exchange = transfer.returnValues.p1/* exchange */
      var transfer_receiver = transfer.returnValues.p3/* receiver */
      var transfer_sender = transfer.returnValues.p2/* sender */
      var transfer_amount = transfer.returnValues.p4/* amount */
      var transfer_depth = transfer.returnValues.p7/* depth */
      var amount = get_actual_number(transfer_amount, transfer_depth)
      
      if(transfer_receiver == recipient){
        if(iTransfer_objects[block][transfer_sender] == null){
          iTransfer_objects[block][transfer_sender] = []
        }
        iTransfer_objects[block][transfer_sender].push({'exchange':transfer_exchange, 'receiver':transfer_receiver, 'sender':transfer_sender, 'amount':amount })
      }
    });
  });

  return iTransfer_objects
}

/* hashes data using keccak256 formula in web3 */
function hash_my_data(h_data){
  const web3 = data['E25']['url'] != null ? new Web3(data['E25']['web3'][data['E25']['url']]): new Web3(data['E25']['web3']);
  var hash = web3.utils.keccak256(h_data.toString())
  return hash
}





/* calculates the results of a poll */
async function calculate_poll_results(static_poll_data, poll_id, file_objects, poll_e5){
  try{
    var verification_data = await verify_poll_data(static_poll_data, file_objects, poll_e5, poll_id)/* call the verification function that verifies that the supplied registered voter data is valid and matches the originally recorded data. */
    if(!verification_data.is_valid){
      /* if invalid, return */
      return { success:false, message: 'Verification failed. Your provided data is invalid.', error: verification_data.message }
    }
  }
  catch(e){
    return { success:false, message: 'Your provided data may be malformed', error: e }
  }

  const poll_e5s = static_poll_data.poll_e5s/* the e5s that were selected for the poll */
  const poll_votes = {}/* initialize an object to hold all the cast votes */
  var does_poll_contain_votes = false;

  for(var i=0; i<poll_e5s.length; i++){
    var event_votes = await filter_events(poll_e5s[i], 'E52', 'e4', { p1/* target_id */: 25, p3/* context */:poll_id, p5/* int_data */: parseInt(poll_e5s[i].replace('E','')) }, null)
    if(event_votes.length > 0){/* if a vote exists */
      does_poll_contain_votes = true;
    }
    poll_votes[poll_e5s[i]] = event_votes/* record the event array under the e5 key */
  }

  if(!does_poll_contain_votes){/* if no votes have been cast in the poll, return */
    return { success: false, message: 'Inconclusive consensus. No votes were found.', error: null }
  }
  
  try{
    const voter_weights = await fetch_voter_account_weights(static_poll_data, poll_votes)
    var current_results = await runPollVoteCounterWorker({poll_votes, static_poll_data, file_objects, voter_weights})/* run the poll vote counter worker in a background thread */
    return { success: true, message: '', error: null, results: current_results }
  }
  catch(e){
    return { success: false, message: 'something went wrong during the calculation process', error: e }
  }
}

/* verifies that the poll data supplied is valid and matches the original */
async function verify_poll_data(static_poll_data, file_objects, e5, poll_id){
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);/* initialize a web3 object */
  const e52_contract = new web3.eth.Contract(E52_CONTRACT_ABI, data[e5]['addresses'][1]);
  var author = await e52_contract.methods.f133(poll_id).call((error, result) => {});/* read the author owner of the poll */
  if(author == 0) return { is_valid: false, message: 'No author found with provided poll id' };/* if the author value is 0, return */

  var filtered_events = await filter_events(e5, 'E52', 'e4', { p1/* target_id */: poll_id, p2/* sender_acc_id */: author, p3/* context */:42 }, null)/* fetch the hash record events under the specific poll  */
  
  if(filtered_events.length == 0){/* if no hash record was made, return */
    return { is_valid: false, message: 'No hash record made with specific poll object' }
  }
  const final_valid_hash = filtered_events[0].returnValues.p4/* string_data */
  const final_static_poll_data_hash = hash_my_data(JSON.stringify(static_poll_data))
  if(final_static_poll_data_hash != final_valid_hash){/* require the hash generated from the supplied poll data matches the hash recorded on the blockchain */
    return { is_valid: false, message: `The original poll data object provided does not generate a hash matching the record found on the blockchain.` }
  }

  const csv_data = file_objects.csv_files
  const json_data = file_objects.json_files
  for(var i=0; i<csv_data.length; i++){/* for each csv file */
    var csv_file = csv_data[i]
    var provided_hash = csv_file['data'].data/* the hash provided for the csv file in focus */
    var data_hash = await generate_hash(JSON.stringify(csv_file['data'].final_obj))
    if(data_hash != provided_hash){/* if the provided hash doesnt match the hash of the voter retistry provided, return */
      return { is_valid: false, message: 'The hash generated from the csv final object does not match the hash youve provided.' }
    }
    var specific_csv_object = static_poll_data.csv_files.find(e => e['name'] === csv_file['name']);/* fetch the csv file object matching the csv file in focus */
    if(specific_csv_object == null){/* if none was found, return */
      return { is_valid: false, message: `The original poll data object provided does not contain a file titled ${csv_file['name']} that youve provided` }
    }
    var specific_csv_object_hash = specific_csv_object['data'].data/* the csv file hash from the csv file in the static poll data value */
    if(data_hash != specific_csv_object_hash){/* if the hash doesnt match the hash provided in the csv file in focus and consequently the hash generated by the voter registry object supplied, return */
      return { is_valid: false, message: `The hash of the data youve provided under the file ${csv_file['name']} does not match the original file hash that was first posted` }
    }
  }

  for(var i=0; i<json_data.length; i++){
    var json_file = json_data[i]
    var provided_hash = json_file['data'].data
    var data_hash = await generate_hash(JSON.stringify(json_file['data'].final_obj))
    if(data_hash != provided_hash){
      return { is_valid: false, message: 'The hash generated from the json final object does not match the hash youve provided.' }
    }
    var specific_json_object = static_poll_data.json_files.find(e => e['name'] === json_file['name'])
    if(specific_json_object == null){
      return { is_valid: false, message: `The original poll data object provided does not contain a file titled ${json_file['name']} that youve provided` }
    }
    var specific_json_object_hash = specific_json_object['data'].data
    if(data_hash != specific_json_object_hash){
      return { is_valid: false, message: `The hash of the data youve provided under the file ${json_file['name']} does not match the original file hash that was first posted` }
    }
  }

  return { is_valid: true, message: '', author }/* if everything is valid, return */
}

/* initializes background thread in the polls.js file */
function runPollVoteCounterWorker(poll_data) {
  return new Promise((resolve, reject) => {
      const worker = new Worker('./polls.cjs', {
          workerData: poll_data
      });
      worker.on('message', resolve);
      worker.on('error', reject);
      worker.on('exit', (code) => {
      if (code !== 0)
          reject(new Error(`Worker stopped with exit code ${code}`));
      });
  });
}




/* returns false if basic data being uploaded doesnt exceed 0.5 mbs */
function is_basic_data_upload_size_valid(string_array){
  var is_valid = true;
  for(var i=0; i<string_array.length; i++){
    var object_string_length = lengthInUtf8Bytes(string_array[i])
    if(object_string_length > (1024 * 530)){
      is_valid = false
    }
  }
  return is_valid
}

/* calculates the chart data to display in requested subscription */
async function calculate_income_stream_data_points(subscription_object, steps, filter_value, token_name_data){
  const subscription_e5 = subscription_object['e5']
  const subscription_id = subscription_object['id']
  const events = await filter_events(subscription_e5, 'F5', 'e1', { p1/* target_id */: subscription_id}, null)
  if(events.length == 0){
    return { data: {}, success:false, reason: 'No payment events Found' }
  }
  const all_modification_events = await filter_events(subscription_e5, 'F5', 'e5', { p1/* target_id */: subscription_id}, null)

  const price_data_snapshots = get_price_data_snapshots(all_modification_events, subscription_object)
  var object_data = []
  var total_payment_data = {}
  const starting_time = Math.floor(Date.now()/1000) - filter_value

  try{
    const payment_history = {}
    for(var j=0; j<events.length; j++){
        const time_units_bought = events[j].returnValues.p3/* time_units_paid_for */
        const paying_account = events[j].returnValues.p2/* sender_acc_id */
        const paying_time = parseInt(events[j].returnValues.p5/* timestamp */)
        if(payment_history[paying_account] == null){
            payment_history[paying_account] = []
        }
        const price_snapshot = price_data_snapshots.find(e => (paying_time > e['from'] && paying_time < e['to']))
        if(price_snapshot != null){
            const time_unit = price_snapshot['time_unit']
            const prices_used = price_snapshot['prices']
            if(payment_history[paying_account].length == 0){
                const to = bigInt(paying_time).plus((bigInt(time_units_bought).multiply(bigInt(time_unit))))
                payment_history[paying_account].push({'from':paying_time, 'to':to, 'prices':prices_used})
            }else{
                const last_payment_item = payment_history[paying_account][payment_history[paying_account].length -1]
                if(last_payment_item['to'] > paying_time){
                    //account added to ther existing subscription before expiry
                    const to = bigInt(last_payment_item['to']).plus((bigInt(time_units_bought).multiply(bigInt(time_unit))))
                    
                    payment_history[paying_account].push({'from':paying_time, 'to':to, 'prices':prices_used})
                }else{
                    // account returned to pay subscription after expiry
                    const to = bigInt(paying_time).plus((bigInt(time_units_bought).multiply(bigInt(time_unit))))
                    payment_history[paying_account].push({'from':paying_time, 'to':to, 'prices':prices_used})
                }
            }
        }
    }
    const time_steps = []
    const steps_to_use = Math.floor((Math.floor(Date.now()/1000) - starting_time) / steps)
    for(var l=0; l<steps_to_use; l++){
        var start = time_steps.length == 0 ? starting_time + (steps * l) : time_steps[time_steps.length -1]['end_time']+1
        var end = start + (steps-1)
        time_steps.push({'start_time':start, 'end_time':end})
    }
    // console.log('income_stream_data_points', 'time_steps', time_steps.length)
    for(var i=0; i<time_steps.length; i++){
        const focused_step = time_steps[i]
        const valid_user_keys = Object.entries(payment_history).filter(([key, value]) => {
            var result = value.filter(function (payment_object) {
              return (
                bigInt(focused_step['start_time']).greaterOrEquals(bigInt(payment_object['from'])) && bigInt(focused_step['start_time']).lesserOrEquals(bigInt(payment_object['to']))
              )
            })
            return result.length > 0
          }
        );
        const price_snapshot = price_data_snapshots.find(e => ( focused_step['start_time'] >= e['from'] && focused_step['end_time'] <= e['to'] ) )
        
        if(price_snapshot != null){
            // const number_count = Object.keys(valid_user_keys).length
            const number_count = valid_user_keys.length
            object_data.push({'count':number_count, 'price_data':price_snapshot})
        }
    }
  }catch(e){
    return { object_data: {}, success:false, reason: e.toString() }
  }

  for(var w=0; w<object_data.length; w++){
      const focused_data_point = object_data[w]
      const focused_time_unit = focused_data_point['price_data']['time_unit']
      const focused_payment_exchange_items = focused_data_point['price_data']['prices']
      const paying_accounts = focused_data_point['count']
      const time_share = steps / focused_time_unit
      if(total_payment_data == null){
          focused_payment_exchange_items.forEach(price_object => {
              total_payment_data[price_object['id']] = bigInt(0)
          });
      }
      focused_payment_exchange_items.forEach(price_object => {
          var total_amount_for_period = Math.floor((bigInt(paying_accounts).multiply(price_object['amount'])) * time_share)
          total_payment_data[price_object['id']] = bigInt(total_payment_data[price_object['id']]).plus(bigInt(total_amount_for_period))
      });
  }


  var xVal = 1, yVal = 0;
  var dps = [];
  var noOfDps = 100;
  var factor = Math.round(object_data.length/noOfDps) +1;
  var largest_number = get_total_supply_interval_figure(object_data)
  for(var v = 0; v < noOfDps; v++) {
    var pos = factor * xVal
    const focused_data_point = object_data[pos]
    yVal = 0
    if(focused_data_point != null && focused_data_point['count'] != 0 && largest_number != 0){
      // yVal = parseInt(bigInt(focused_data_point['count']).multiply(100).divide(largest_number))
      const price_data =  focused_data_point['price_data']['prices']
      var selected_price_item = price_data[0]
      for(var p = 0; p < price_data.length; p++) {
        const price_item = price_data[p]
        if(price_item['id'] == 3 || price_item['id'] == 5){
          if(selected_price_item['id'] != 3 && selected_price_item['id'] != 5){
            selected_price_item = price_item
          }
        }
      }
      yVal = bigInt(selected_price_item['amount']).multiply(focused_data_point['count'])
    }
    
    if(yVal != null && focused_data_point != null){
      if(v == 25 || v == 76){
        const price_data =  focused_data_point['price_data']['prices']
        var selected_price_item = price_data[0]
        for(var p = 0; p < price_data.length; p++) {
          const price_item = price_data[p]
          if(price_item['id'] == 3 || price_item['id'] == 5){
            if(selected_price_item['id'] != 3 && selected_price_item['id'] != 5){
              selected_price_item = price_item
            }
          }
        }
        const final_price_amount = bigInt(selected_price_item['amount']).multiply(focused_data_point['count'])
        const token_name = token_name_data[selected_price_item['id']]

        dps.push({x: xVal,y: (yVal), indexLabel: ""+format_account_balance_figure(final_price_amount)+` ${token_name}`});//
      }else{
        dps.push({x: xVal, y: (yVal)});//
      }
      xVal++;
    }
  }

  const scale = bigInt(largest_number).divide(1) == 0 ? 1 : bigInt(largest_number).divide(1)
  return { object_data: {dps, total_payment_data, scale}, success:true }
}

/* gets the largest figure from an array of items */
function get_total_supply_interval_figure(valid_data){
  var largest = 0
  valid_data.forEach(valid_data_item => {
      if(valid_data_item['count'] > largest){
          largest = valid_data_item['count']
      }
  });
  return largest
}

/* returns an object containing the price data of a given subscription over time */
function get_price_data_snapshots(modification_events, object){
  const original_price_data = object['ipfs'].price_data
  const original_time_unit = object['ipfs'].time_unit == 0 ? 60*53 : object['ipfs'].time_unit
  const original_time = parseInt(object['event'].returnValues.p4/* timestamp */)
  const now = Math.floor(Date.now()/1000)
  const snapshots = [{'from':original_time, 'prices':original_price_data, 'time_unit':original_time_unit, 'to':now}]

  modification_events.forEach(event => {
      const config_item_array = event.returnValues.p3/* config_item_array */
      const config_item_pos = event.returnValues.p4/* config_item_pos */
      const new_config_item = event.returnValues.p5/* new_config_item */
      const timestamp = parseInt(event.returnValues.p6/* timestamp */)

      const last_configuration = structuredClone(snapshots[snapshots.length -1])
      if(config_item_array == 3/* amounts_for_buying */){
          last_configuration['prices'][config_item_pos]['amount'] = new_config_item
          last_configuration['from'] = timestamp
          snapshots[snapshots.length -1]['to'] = timestamp - 1
          snapshots.push(last_configuration)
      }
      else if(config_item_array == 1 && config_item_pos == 5/* <5>time_unit */){
          last_configuration['time_unit'] = new_config_item == 0 ? 60*53 : new_config_item
          last_configuration['from'] = timestamp
          snapshots[snapshots.length -1]['to'] = timestamp - 1
          snapshots.push(last_configuration)
      }
  });

  return snapshots
}









/*  */
function record_stream_event(file, chunk_length, ip){
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const timestamp_id = now.getTime()

  if(file_data_steams[timestamp_id] == null){
    file_data_steams[timestamp_id] = {}
  }

  if(file_data_steams[timestamp_id][file] == null){
    file_data_steams[timestamp_id][file] = bigInt(0)
  }

  file_data_steams[timestamp_id][file] = bigInt(file_data_steams[timestamp_id][file]).plus(bigInt(chunk_length))

  ipAccessTimestamps[ip+file]['bytes'] = bigInt(file_data_steams[timestamp_id][file]).plus(bigInt(chunk_length))
}

function record_view_event(file){
  if(data['file_streams'][file] == null){
    data['file_streams'][file] = 0
  }
  data['file_streams'][file]++
}

function backup_stream_count_data_if_large_enough(){
  var keys_to_backup = Object.keys(file_data_steams)
  if(keys_to_backup.length > 0){
    //stash backup keys
    const now = Date.now()
    var backup_obj = {}
    keys_to_backup.forEach(key => {
      backup_obj[now] = file_data_steams[key]
    });
    const write_data = JSON.stringify(backup_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    var dir = './stream_data'
    if (!fs.existsSync(dir)){
      fs.mkdirSync(dir);
    }
    fs.writeFile(`stream_data/${now}.json`, write_data, (error) => {
      if (error) {
        console.log(error)
      }else{
        keys_to_backup.forEach(key => {
          data['cold_storage_stream_data_files'][key] = now
          delete file_data_steams[key]
        });
        data['cold_storage_stream_data_files']['backup_array'].push(now)
      }
    });
  }
}

async function get_data_streams_for_files(files){
  var active_time_keys = Object.keys(file_data_steams)
  var cold_storage_time_keys = data['cold_storage_stream_data_files']['backup_array']
  var file_data_objects = {}
  var file_name_function_memory = {}
  var is_loading_file = false

  for(var i=0; i<files.length; i++){
    var focused_file = files[i]
    if(file_data_objects[focused_file] == null){
      file_data_objects[focused_file] = {}
    }
    for(var k=0; k<active_time_keys.length; k++){
      var focused_time_key = active_time_keys[k]
      if(file_data_steams[focused_time_key] != null){
        file_data_objects[focused_file][focused_time_key] = file_data_steams[focused_time_key][focused_file] || bigInt(0)
      }
    }
    for(var j=0; j<cold_storage_time_keys.length; j++){
      var focused_time_key = cold_storage_time_keys[j]
      if(file_name_function_memory[focused_time_key] != null){
        Object.keys(file_name_function_memory[focused_time_key]).forEach(recorded_time => {
          file_data_objects[focused_file][recorded_time] = file_name_function_memory[focused_time_key][recorded_time][focused_file] || bigInt(0)
        });
      }
      else{
        var cold_storage_file_name = data['cold_storage_stream_data_files'][focused_time_key]
        const cached_cold_storage_obj = get_cache_file_if_any(`stream_data/${cold_storage_file_name}.json`)
        if(cached_cold_storage_obj != null){
          Object.keys(cached_cold_storage_obj).forEach(recorded_times => {
            file_data_objects[focused_file][recorded_times] = cached_cold_storage_obj[recorded_times][focused_file] || bigInt(0)
          });
          if(get_object_size_in_mbs(file_name_function_memory) + get_object_size_in_mbs(cached_cold_storage_obj) < 100){
            if(file_name_function_memory[focused_time_key] != null){
              file_name_function_memory[focused_time_key] = (cached_cold_storage_obj)
            }
          }
          continue;
        }
        is_loading_file = true
        fs.readFile(`stream_data/${cold_storage_file_name}.json`, (error, rdata) => {
          if (error) {
            // console.error(error);
          }else{
            var cold_storage_obj = JSON.parse(rdata.toString())
            cache_read_file(cold_storage_obj, `stream_data/${cold_storage_file_name}.json`)
            Object.keys(cold_storage_obj).forEach(recorded_times => {
              file_data_objects[focused_file][recorded_times] = cold_storage_obj[recorded_times][focused_file] || bigInt(0)
            });
            if(get_object_size_in_mbs(file_name_function_memory) + get_object_size_in_mbs(cold_storage_obj) < 100){
              if(file_name_function_memory[focused_time_key] != null){
                file_name_function_memory[focused_time_key] = cold_storage_obj
              }
            }
          }
          is_loading_file = false
        });
        while (is_loading_file == true) {
          if (is_loading_file == false) break
          await new Promise(resolve => setTimeout(resolve, 700))
        }
      }
    }
  }

  return file_data_objects
}

function get_file_views(files){
  const return_views_data = {}
  files.forEach(file => {
    var stream_count = data['file_streams'][file]
    if(stream_count == null){
      stream_count = 0
    }
    return_views_data[file] = stream_count
  });
  return return_views_data
}









function reset_ip_access_timestamp_object(){
  var keys = Object.keys(ipAccessTimestamps)
  const now = Date.now();
  keys.forEach(key => {
    var lastAccess = ipAccessTimestamps[key]['time']
    if(now - lastAccess < RATE_LIMIT_WINDOW){
      delete ipAccessTimestamps[key]
    }
  });
}

async function calculate_income_stream_for_multiple_subscriptions(subscription_objects, steps, filter_value, file_view_data){
  const subscription_object_keys = Object.keys(subscription_objects)
  const total_payment_data_for_subscriptions = {}
  const now = new Date();
  const firstOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const last_month_date = new Date(firstOfThisMonth.getTime() - 1);
  const starting_time = Math.floor(last_month_date.getTime()/1000) - filter_value
  const starting_time_date = new Date(starting_time*1000);
  const end_time = last_month_date.getTime()

  if(starting_time > (end_time / 1000)){
    return { data: {}, success:false, reason: 'The filter value provided is invalid' }
  }

  const subscription_e5s = []
  const transaction_event_object = {}

  for(var i=0; i<subscription_object_keys.length; i++){
    const subscription_object = subscription_objects[subscription_object_keys[i]]
    const subscription_e5 = subscription_object['e5']
    const subscription_id = subscription_object['id']
    const events = await filter_events(subscription_e5, 'F5', 'e1', { p1/* target_id */: subscription_id}, null)
    if(events.length > 0){
      subscription_e5s.push(subscription_e5)
      const all_modification_events = await filter_events(subscription_e5, 'F5', 'e5', { p1/* target_id */: subscription_id}, null)

      transaction_event_object[subscription_e5] = await filter_events(subscription_e5, 'E5', 'e4', {}, null)

      const price_data_snapshots = get_price_data_snapshots(all_modification_events, subscription_object)
      var object_data = []
      var total_payment_data = {}

      try{
        const payment_history = {}
        for(var j=0; j<events.length; j++){
            const time_units_bought = events[j].returnValues.p3/* time_units_paid_for */
            const paying_account = events[j].returnValues.p2/* sender_acc_id */
            const paying_time = parseInt(events[j].returnValues.p5/* timestamp */)
            if(payment_history[paying_account] == null){
                payment_history[paying_account] = []
            }
            const price_snapshot = price_data_snapshots.find(e => (paying_time > e['from'] && paying_time < e['to']))
            if(price_snapshot != null){
                const time_unit = price_snapshot['time_unit']
                const prices_used = price_snapshot['prices']
                if(payment_history[paying_account].length == 0){
                    const to = bigInt(paying_time).plus((bigInt(time_units_bought).multiply(bigInt(time_unit))))
                    payment_history[paying_account].push({'from':paying_time, 'to':to, 'prices':prices_used})
                }else{
                    const last_payment_item = payment_history[paying_account][payment_history[paying_account].length -1]
                    if(last_payment_item['to'] > paying_time){
                        //account added to ther existing subscription before expiry
                        const to = bigInt(last_payment_item['to']).plus((bigInt(time_units_bought).multiply(bigInt(time_unit))))
                        
                        payment_history[paying_account].push({'from':paying_time, 'to':to, 'prices':prices_used})
                    }else{
                        // account returned to pay subscription after expiry
                        const to = bigInt(paying_time).plus((bigInt(time_units_bought).multiply(bigInt(time_unit))))
                        payment_history[paying_account].push({'from':paying_time, 'to':to, 'prices':prices_used})
                    }
                }
            }
        }
        const time_steps = []
        const steps_to_use = Math.floor((Math.floor(end_time/1000) - starting_time) / steps)
        for(var l=0; l<steps_to_use; l++){
            var start = time_steps.length == 0 ? starting_time + (steps * l) : time_steps[time_steps.length -1]['end_time']+1
            var end = start + (steps-1)
            time_steps.push({'start_time':start, 'end_time':end})
        }
        // console.log('income_stream_data_points', 'time_steps', time_steps.length)
        for(var m=0; m<time_steps.length; m++){
            const focused_step = time_steps[m]
            const valid_user_keys = Object.entries(payment_history).filter(([key, value]) => {
                    var result = value.filter(function (payment_object) {
                        return (
                            bigInt(focused_step['start_time']).greaterOrEquals(bigInt(payment_object['from'])) && bigInt(focused_step['start_time']).lesserOrEquals(bigInt(payment_object['to']))
                        )
                    })
                    return result.length > 0
                }
            );
            const price_snapshot = price_data_snapshots.find(e => ( focused_step['start_time'] >= e['from'] && focused_step['end_time'] <= e['to'] ) )
            
            if(price_snapshot != null){
                // const number_count = Object.keys(valid_user_keys).length
                const number_count = valid_user_keys.length
                object_data.push({'count':number_count, 'price_data':price_snapshot})
            }
        }
      }catch(e){
        return { object_data: {}, success:false, reason: e.stack }
      }

      for(var w=0; w<object_data.length; w++){
          const focused_data_point = object_data[w]
          const focused_time_unit = focused_data_point['price_data']['time_unit']
          const focused_payment_exchange_items = focused_data_point['price_data']['prices']
          const paying_accounts = focused_data_point['count']
          const time_share = steps / focused_time_unit
          if(total_payment_data == null){
              focused_payment_exchange_items.forEach(price_object => {
                  total_payment_data[price_object['id']] = bigInt(0)
              });
          }
          focused_payment_exchange_items.forEach(price_object => {
              var total_amount_for_period = Math.floor((bigInt(paying_accounts).multiply(price_object['amount'])) * time_share)
              total_payment_data[price_object['id']] = bigInt(total_payment_data[price_object['id']]).plus(bigInt(total_amount_for_period))
          });
      }

      total_payment_data_for_subscriptions[subscription_object_keys[i]] = total_payment_data
    }
  }
  
  const valid_time_list = get_time_list(starting_time_date, last_month_date)
  var total_data_bytes_streamed = bigInt(0)
  const valid_user_stream_data = {}

  for(var t=0; t<file_view_data.length; t++){
    const stream_user_item = file_view_data[t]
    const stream_data_object = stream_user_item['view_data'].files_stream_count
    const stream_keys = Object.keys(stream_data_object)
    var bytes_stream_count = bigInt(0)
    stream_keys.forEach(key => {
      if(parseInt(key) >= (starting_time * 1000) && parseInt(key) <= end_time){
        total_data_bytes_streamed = bigInt(total_data_bytes_streamed).plus(stream_data_object[key])
        bytes_stream_count = bigInt(bytes_stream_count).plus(stream_data_object[key]) 
      }
    });
    const user_e5_id = stream_user_item['e5']+':'+stream_user_item['author']
    if(valid_user_stream_data[user_e5_id] == null){
      valid_user_stream_data[user_e5_id] = bigInt(0)
    }
    valid_user_stream_data[user_e5_id] = bigInt(valid_user_stream_data[user_e5_id]).plus(bytes_stream_count)
  }

  const final_payment_info = {}
  const user_stream_data_keys = Object.keys(valid_user_stream_data)
  console.log('user_stream_data_keys', user_stream_data_keys)
  for(var k=0; k<user_stream_data_keys.length; k++){
    const user_e5_id = user_stream_data_keys[k]
    if(final_payment_info[user_e5_id] == null){
      final_payment_info[user_e5_id] = {}
    }
    const subscription_keys = Object.keys(total_payment_data_for_subscriptions)
    // console.log('subscription_object', 'subscription_keys', subscription_keys)
    for(var s=0; s<subscription_keys.length; s++){
      const subscription_id = subscription_keys[s]
      const subscription_payment_data = total_payment_data_for_subscriptions[subscription_id]
      const subscription_object = subscription_objects[subscription_id]
      // console.log('subscription_object', subscription_object, subscription_id)
      const subscription_e5 = subscription_object['e5']
       
      const focused_exchanges = Object.keys(subscription_payment_data)
      for(var r=0; r<focused_exchanges.length; r++){
        const exchange_id = focused_exchanges[r]
        const total_collected_amounts = subscription_payment_data[exchange_id]
        if(
          bigInt(total_collected_amounts).equals(bigInt(0)) || 
          bigInt(total_data_bytes_streamed).equals(bigInt(0)) || 
          bigInt(valid_user_stream_data[user_e5_id]).equals(bigInt(0))
        ){
          final_payment_info[user_e5_id][(subscription_e5+':'+exchange_id)] = bigInt(0)
        }else{
          const users_amount_share = bigInt(total_collected_amounts).multiply(bigInt(valid_user_stream_data[user_e5_id])).divide(bigInt(total_data_bytes_streamed))
          final_payment_info[user_e5_id][(subscription_e5+':'+exchange_id)] = users_amount_share
        }
      }
    }
  }

  const user_account_data = {}
  const user_account_addresses = []
  const searched_account_e5_ids = []
  for(var p=0; p<user_stream_data_keys.length; p++){
    const user_e5_id = user_stream_data_keys[p]
    
    if(user_account_data[user_e5_id] == null){
      const user_e5 = user_e5_id.split(':')[0]
      const user_id = user_e5_id.split(':')[1]

      // const web3 = data[user_e5]['url'] != null ? new Web3(data[user_e5]['web3'][data[user_e5]['url']]): new Web3(data[user_e5]['web3']);
      // const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, data[user_e5]['addresses'][0]);
      // await new Promise(resolve => setTimeout(resolve, 1500))
      // const account_address = await e5_contract.methods.f289(user_id).call((error, result) => {});

      const accounts_transaction_events = transaction_event_object[user_e5].find(e => e.returnValues.p1/* sender_account_id */ == user_id)

      const account_address = accounts_transaction_events.returnValues.p2/* sender_address */

      user_account_data[user_e5_id] = {'address':account_address, 'accounts':{}}   
      user_account_addresses.push(account_address)  
      searched_account_e5_ids.push(user_e5_id) 
    }
  }

  for(var q=0; q<subscription_e5s.length; q++){
    const e5 = subscription_e5s[q]
    const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
    const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, data[e5]['addresses'][0]);
    const account_ids = await e5_contract.methods.f167([],user_account_addresses, 2).call((error, result) => {});
    account_ids.forEach((account, index) => {
      const user_e5_id = searched_account_e5_ids[index]
      user_account_data[user_e5_id]['accounts'][e5] = account
    });
  }
  
  return { 
    object_data: {
      final_payment_info, 
      total_payment_data_for_subscriptions, 
      end_time: last_month_date.getTime(),
      start_time:(starting_time*1000),
      total_data_bytes_streamed, 
      valid_user_stream_data,
      user_account_data,
    },
    success: true
  }
}

function get_time_list(startDate, endDate) {
  const dates = [];
  const date = new Date(startDate.getFullYear(), startDate.getMonth(), 1);

  while (date <= endDate) {
    const month = date.getMonth() + 1;
    const year = date.getFullYear(); 
    const timestamp_id = year.toString()+':'+month.toString()

    dates.push(timestamp_id);
    date.setMonth(date.getMonth() + 1);
  }

  return dates.reverse();
}

function record_file_data(file_names, binaries, account, file_types){
  for(var i=0; i<binaries.length; i++){
    const file_name = file_names[i]
    var binaryData = binaries[i]
    var file_size = get_length_of_binary_files_in_mbs([binaryData])[0]
    data['uploaded_files_data'][file_name] = {'size':file_size, 'owner':account, 'time':Date.now(), 'extension':file_types[i]}
  }
}







function delete_unrenewed_files(){
  const current_month = new Date().getMonth()
  if(current_month != 6) return;
  var files = Object.keys(data['uploaded_files_data'])
  files.forEach(file => {
    if(data['uploaded_files_data'][file]['deleted'] == null && !is_file_ok_to_stream(file)){
      data['uploaded_files_data'][file]['deleted'] = true;
      var extension = data['uploaded_files_data'][file]['extension']

      if(extension != null){
        var dir = `./storage_data/${file}.${extension}`
        fs.unlink(dir, (err) => {
          if (err) {
            console.error('Failed to delete file:', err);
          } else {
            console.log('File deleted successfully.');
          }
        });
      }
    }
  });
}

function is_file_ok_to_stream(file){
  if(data['uploaded_files_data'][file] == null || data['uploaded_files_data'][file]['deleted'] == true) return false;
  var upload_time = data['uploaded_files_data'][file]['time']
  var current_year = new Date().getFullYear()
  var upload_year = upload_time == null ? current_year : new Date(upload_time).getFullYear();

  if(upload_year == current_year){
    return true;
  }

  var required_years = []
  for(var i=upload_year; i<current_year; i++){
    if(i == current_year-1 && new Date().getMonth() < 5){
      
    }
    else{
      required_years.push(i)
    }
  }

  if(required_years.length == 0){
    return true;
  }

  var is_ok = true;
  const my_paid_years = data['uploaded_files_data'][file]['renewals'] == null ? [] : data['uploaded_files_data'][file]['renewals']
  required_years.forEach(year => {
    if(!my_paid_years.includes(year)){
      is_ok = false
    }
  });

  return is_ok
}

function get_file_renewal_data(files){
  const return_data = {}
  files.forEach(file => {
    const my_paid_years = data['uploaded_files_data'][file] == null ? [] : (data['uploaded_files_data'][file]['renewals'] == null ? [] : data['uploaded_files_data'][file]['renewals'])
    return_data[file] = my_paid_years
  });
  return return_data
}

function get_files_statuses(files){
  const return_data = {}
  files.forEach(file => {
    const is_file_deleted = data['uploaded_files_data'][file] == null ? false : (data['uploaded_files_data'][file]['deleted'] == null ? false : data['uploaded_files_data'][file]['deleted'])
    return_data[file] = is_file_deleted
  });
  return return_data
}








function format_account_balance_figure(amount){
  if(amount == null){
    amount = 0;
  }
  if(amount < 1_000_000_000){
    return number_with_commas(amount.toString())
  }else{
    var power = amount.toString().length - 9
    return number_with_commas(amount.toString().substring(0, 9)) +'e'+power
  }
  
}

function delete_accounts_file(file){
  if(data['uploaded_files_data'][file] != null && data['uploaded_files_data'][file]['deleted'] == null){
    data['uploaded_files_data'][file]['deleted'] = true;
    var extension = data['uploaded_files_data'][file]['extension']

    if(extension != null){
      var dir = `./storage_data/${file}.${extension}`
      fs.unlink(dir, (err) => {
        if (err) {
          console.error('Failed to delete file:', err);
        } else {
          console.log('File deleted successfully.');
        }
      });
    }
  }
}

async function is_privacy_signature_valid(signature){
  if(signature == null || signature == ''){
    return false
  }
  if(privacy_address == null || privacy_address == ''){
    return true;
  }
  const e5 = 'E25'
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  try{
    var current_block_number = sync_block_number != 0 ? sync_block_number : Number(await web3.eth.getBlockNumber())
    // const block_mod = data['block_mod'] == null ? 10 : data['block_mod']
    const block_mod = 40;
    var signature_data = Math.floor(current_block_number/block_mod)
    var value1 = await check_privacy_signature(signature, web3, signature_data)
    if(value1 == true){
      return true
    }
    var value2 = null;
    if(current_block_number % block_mod <= 3){
      var signature_data2 = signature_data - 1
      value2 = await check_privacy_signature(signature, web3, signature_data2)
      if(value2 == true){
        return true
      }
    }
    return false
  }
  catch(e){
    log_error(e)
    return false
  }
}

async function check_privacy_signature(signature, web3, signature_data){
  try{
    const derived_address = await web3.eth.accounts.recover(signature_data.toString(), signature)
    if(derived_address.toString() == privacy_address.toString()){
      return true;
    }
    return false
  }
  catch(e){
    log_error(e)
    return false
  }
}

function clear_rate_limit_info(){
  const threshold = Date.now() - 10_000; // Keep only last 10 seconds
  for (const [ip, time] of rateLimitMap.entries()) {
    if (time < threshold) {
      rateLimitMap.delete(ip);
    }
  }

  const keys_threshold = Date.now() - (5*60*60*1000)
  for (const [ip, key_data] of userKeysMap.entries()) {
    if (key_data['time'] < keys_threshold) {
      userKeysMap.delete(ip);
    }
  }
}

async function record_ram_rom_usage(){
  const rom_usage = await get_maximum_available_disk_space();
  const network_usage_stats = {}
  //await get_network_usage_info();
  const total_streamed_data_traffic = get_total_traffic_stream_info_and_delete_old_data();
  const consumed = rom_usage.total - rom_usage.free
  const memoryUsage = process.memoryUsage();
  const free_ram = os.freemem();
  const obj = {
    1/* 'consumed_rom' */:consumed,//in megabytes
    2/* 'network' */:network_usage_stats,
    3/* 'rss' */:memoryUsage.rss,
    4/* 'heapTotal' */:memoryUsage.heapTotal,
    5/* 'heapUsed' */:memoryUsage.heapUsed,
    6/* 'external' */:memoryUsage.external,
    7/* 'free_ram' */:free_ram,
    8/* 'data_sent' */:total_streamed_data_traffic.sent,
    9/* 'data_received' */:total_streamed_data_traffic.received,
  }
  const now = Date.now();
  data['memory_stats'][now] = obj
}








function delete_older_ram_rom_usage_stats(){
  var keys = Object.keys(data['memory_stats'])
  const threshold = Date.now() - 30*24*60*60*1000;
  const storage_object = {}
  keys.forEach(time => {
    if(parseInt(time) < threshold){
      storage_object[time] = structuredClone(data['memory_stats'][time])
      delete data['memory_stats'][time]
    }
  });
  if(Object.keys(storage_object).length == 0) return;
  write_stat_to_cold_storage(storage_object, 'memory_stats_history', 'cold_storage_memory_stats', true)
}

function record_request(endpoint){
  const timestamp = Math.floor(Date.now() / (5*60*1000)) * (5*60*1000)
  if(data['request_stats'][timestamp] == null){
    data['request_stats'][timestamp] = {}
  }
  if(data['request_stats'][timestamp][endpoint] == null){
    data['request_stats'][timestamp][endpoint] = 0
  }
  data['request_stats'][timestamp][endpoint] ++
}

function delete_older_request_stats(){
  var keys = Object.keys(data['request_stats'])
  const threshold = Date.now() - 30*24*60*60*1000;
  const storage_object = {}
  keys.forEach(time => {
    if(parseInt(time) < threshold){
      storage_object[time] = structuredClone(data['request_stats'][time])
      delete data['request_stats'][time]
    }
  });
  if(Object.keys(storage_object).length == 0) return;
  write_stat_to_cold_storage(storage_object, 'request_stats_history', 'cold_storage_request_stats')
}

function write_stat_to_cold_storage(storage_object, directory, datapoint, should_watch_file = false, timestamp_id=Date.now()){
  const write_data = JSON.stringify(storage_object, (_, v) => typeof v === 'bigint' ? v.toString() : v)
  var dir = `./${directory}`
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
  }
  const file_path = `${directory}/${timestamp_id}.json`
  fs.writeFile(file_path, write_data, (error) => {
    if (error) {
      console.log(error)
    }else{
      if(data[datapoint] == null){
        data[datapoint] = []
      }
      data[datapoint].push(timestamp_id)
      data[datapoint] = data[datapoint].slice().sort((a, b) => a - b)
      if(should_watch_file == true){
        watch_specific_file(file_path)
      }
    }
  });
}

async function get_traffic_stats_history(filter_time){
  const selected_cold_storage_request_stat_files = data['cold_storage_request_stats'].filter(function (time) {
    return (parseInt(time) >= parseInt(filter_time))
  });
  const selected_cold_storage_memory_stat_files = data['cold_storage_memory_stats'].filter(function (time) {
    return (parseInt(time) >= parseInt(filter_time))
  });

  var selected_cold_storage_request_stat_obj = {}
  const request_keys = Object.keys(data['request_stats'])
  request_keys.forEach(time => {
    if(time >= filter_time){
      selected_cold_storage_request_stat_obj[time] = structuredClone(data['request_stats'][time])
    }
  });
  for(var i=0; i<selected_cold_storage_request_stat_files; i++){
    const focused_file = selected_cold_storage_request_stat_files[i]
    const object = await read_file(focused_file, 'memory_stats_history')
    Object.assign(selected_cold_storage_request_stat_obj, object);
  }

  var selected_cold_storage_memory_stat_obj = {}
  const memory_keys = Object.keys(data['memory_stats'])
  memory_keys.forEach(time => {
    if(time >= filter_time){
      selected_cold_storage_memory_stat_obj[time] = structuredClone(data['memory_stats'][time])
    }
  });
  for(var e=0; e<selected_cold_storage_memory_stat_files; e++){
    const focused_file = selected_cold_storage_memory_stat_files[e]
    const object = await read_file(focused_file, 'request_stats_history')
    Object.assign(selected_cold_storage_memory_stat_obj, object);
  }

  return { selected_cold_storage_request_stat_obj, selected_cold_storage_memory_stat_obj }
}








async function read_file(cold_storage_file_name, directory){
  var is_loading_file = true
  var cold_storage_obj = {}
  const cached_cold_storage_obj = get_cache_file_if_any(`${directory}/${cold_storage_file_name}.json`)
  if(cached_cold_storage_obj != null){
    return cached_cold_storage_obj
  }
  fs.readFile(`${directory}/${cold_storage_file_name}.json`, (error, rdata) => {
    if (error) {
      // console.error(error);
    }else{
      try{
        cold_storage_obj = JSON.parse(rdata.toString())
      }catch(e){
        log_error(e)
        log_error({stack: 'read file error: data: '+rdata.toString()})
        log_error({stack: 'read file error: edit file: '+`${directory}/${cold_storage_file_name}.json`})
      }//cold_storage_records_folder/cold_storage_records_file.json
      
    }
    is_loading_file = false
  });
  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  cache_read_file(cold_storage_obj, `${directory}/${cold_storage_file_name}.json`)
  return cold_storage_obj
}

function ip_limits(ip){
  if(ip == null){
    return { message: 'Ip address required', success:false };
  }
  const now = Date.now();
  const lastRequestTime = rateLimitMap.get(ip);
  const time_difference = data['ip_request_time_limit'] == null ? 1000 : data['ip_request_time_limit']
  if (lastRequestTime != null && now - lastRequestTime < time_difference) {
    return { message: 'Rate limit exceeded. Wait a bit.', success:false }
  }
  rateLimitMap.set(ip, now);
  return { message: '', success: true }
}

function set_up_error_logs_filestream(){
  const date = new Date();
  const yyyyMmDd = date.toISOString();
  const log_file_name = yyyyMmDd + ':' + Date.now()
  var dir = `./logs`
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
  }
  logStream = fs.createWriteStream(`logs/${log_file_name}.log`, { flags: 'a' })
}

function milliseconds_till_midnight() {
  const now = new Date();
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0, 0, 0, 0
  );
  return nextMidnight - now;
}

function update_logStream(){
  set_up_error_logs_filestream();
  setInterval(set_up_error_logs_filestream, 24*60*60*1000);
}










/* TODO */
async function check_if_log_file_exists(file) {
  try {
    await fs.access(file);
    return true;
  } 
  catch (err) {
    return false;
  }
}

async function schedule_certificate_renewal(){
  if(AUTO_CERTIFICATE_RENEWAL_ENABLED == false){
    return;
  }
  const now = Date.now()
  const next_certificate_renewal_time = await fetch_current_certificate_expiry()
  if(next_certificate_renewal_time == 0){
    return;
  }
  const difference = (next_certificate_renewal_time - now) - 5*60*60*1000
  setTimeout(renew_https_certificates, difference);
}

async function renew_https_certificates(){
  const server_file_name = path.basename(require.main.filename)
  const final_renew_script = 'sudo certbot renew'
  const final_restart_script = `sudo pm2 restart ${server_file_name}`
  
  exec(final_renew_script, (error, stdout, stderr) => {
    if (error) {
      log_error(error)
      return;
    }

    exec(`openssl x509 -enddate -noout -in ${CERTIFICATE_RESOURCE}`, (err, stdout) => {
      if (err){
        log_error(err)
        return;
      }
      const expiry = stdout.trim().split('=')[1];
      const expiry_time = new Date(expiry).getTime()
      
      // Restart server using PM2
      exec(final_restart_script, (restartError, restartStdout, restartStderr) => {
        if (restartError) {
          log_error(restartError)
          return;
        }
        var return_obj = { message: 'Certificate renewal successful.', restartStdout: restartStdout, stdout: stdout, expiry_time: expiry_time, success:true }
        log_error({stack: JSON.stringify(return_obj)})
      });
    });
  });
}

async function fetch_current_certificate_expiry(){
  var is_loading_file = true;
  var expiry_time = 0
  exec(`openssl x509 -enddate -noout -in ${CERTIFICATE_RESOURCE}`, (err, stdout) => {
    if (err){
      log_error(err)
      is_loading_file = false
    }
    const expiry = stdout.trim().split('=')[1];
    expiry_time = new Date(expiry).getTime()
    is_loading_file = false
  });

  while (is_loading_file == true) {
    if (is_loading_file == false) break
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  return expiry_time
}

function log_error(err){
  try{
    if(logStream != null) {
      const divider = '-------------------------------e-----------------------------------'
      logStream.write(`${divider}\n \n ${err.stack}\n \n \n`);
    }
  }catch(e){
    console.log(e)
  }
}









/* stores multiple node binary files in file storage */
async function store_temp_node_files_in_storage(binaries, file_names, temp_id){
  var successful = true;
  for(var i=0; i<binaries.length; i++){
    const binaryData = binaries[i]
    const temp_file_name = `${temp_id}${file_names[i]}.cjs`
    const temp_file_directory = path.join(__dirname, temp_file_name);
    
    var isloading = true;
    fs.writeFile(temp_file_directory, binaryData, (error) => {
      if (error) {
        log_error(error)
        successful = false
      }else{
        console.log("data written correctly");
      }
      isloading = false
    });

    while (isloading == true) {
      if (isloading == false) break
      await new Promise(resolve => setTimeout(resolve, 700))
    }
  }
  return successful;
}

async function test_temp_node_files_in_storage(file_names){
  var successful = true;
  for(var i=0; i<file_names.length; i++){
    const temp_file_name = `${temp_id}${file_names[i]}.cjs`
    const temp_file_directory = path.join(__dirname, temp_file_name);
    var isloading = true;

    exec(`node --check ${temp_file_directory}`, (checkErr, stdout, stderr) => {
      if (checkErr) {
        log_error(checkErr)
        successful = false
      }
      isloading = false
    });

    while (isloading == true) {
      if (isloading == false) break
      await new Promise(resolve => setTimeout(resolve, 700))
    }
  }
  return successful
}

async function copy_temp_node_files_in_storage(file_names, temp_id){
  var successful = true;
  for(var i=0; i<file_names.length; i++){
    const temp_file_name = `${temp_id}${file_names[i]}.cjs`
    const temp_file_directory = path.join(__dirname, temp_file_name);
    const file_name = `${file_names[i]}.cjs`
    var isloading = true;

    fs.copyFile(temp_file_directory, file_name, (copyErr) => {
      if (copyErr) {
        log_error(copyErr)
        successful = false
      }else{
        console.log("data copied correctly");
      }
      isloading = false
    });

    while (isloading == true) {
      if (isloading == false) break
      await new Promise(resolve => setTimeout(resolve, 700))
    }
  }
  return successful;
}

async function delete_temp_node_files_in_storage(file_names, temp_id){
  var successful = true;
  for(var i=0; i<file_names.length; i++){
    const temp_file_name = `${temp_id}${file_names[i]}.cjs`
    const temp_file_directory = path.join(__dirname, temp_file_name);
    var isloading = true;

    fs.unlink(temp_file_directory, (error) => {
      if (error) {
        log_error(error)
        successful = false
      }else{
        console.log("data deleted correctly");
      }
      isloading = false
    });

    while (isloading == true) {
      if (isloading == false) break
      await new Promise(resolve => setTimeout(resolve, 700))
    }
  }
  return successful;
}







async function run_pre_executions(commands){
  var successful = true;
  for(var i=0; i<commands.length; i++){
    const command = commands[i]
    var isloading = true;

    exec(command, (checkErr, stdout, stderr) => {
      if (checkErr) {
        log_error(checkErr)
        successful = false
      }
      isloading = false
    });

    while (isloading == true) {
      if (isloading == false) break
      await new Promise(resolve => setTimeout(resolve, 700))
    }
  }
  return successful
}

function are_all_script_names_vaid(file_names){
  var valid = true;
  file_names.forEach(name => {
    try{
      if(name.endsWith('.cjs') || name.endsWith('.js')){
        valid = false;
      }
    }catch(e){
      valid = false
    }
  });
  return valid;
}

function are_executions_valid(commands){
  var valid = true;
  const knownPMs = ['npm', 'yarn', 'pnpm', 'bun'];
  commands.forEach(command => {
    const firstWord = command.trim().split(/\s+/)[0];
    if(!knownPMs.includes(firstWord)){
      valid = false
    }
  });
  return valid;
}

async function write_block_number(){
  const e5 = 'E25'
  try{
    await check_and_set_default_rpc(e5)
    const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
    sync_block_number = Number(await web3.eth.getBlockNumber())
  }
  catch(error){
    log_error(error)
  }
}







function stash_old_trends_in_cold_storage(){
  const keys = Object.keys(upload_view_trends_data)
  if(keys.length > 0){
    const record_obj = {}
    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    now.setHours(0, 0, 0, 0);
    const cutoff_timestamp = now.getTime();
    keys.forEach(timestamp => {
      if(parseInt(timestamp) < cutoff_timestamp){
        record_obj[timestamp] = structuredClone(upload_view_trends_data[timestamp])
        delete upload_view_trends_data[timestamp]
      }
    });

    if(Object.keys(record_obj).length > 0){
      const recording_tags = []
      Object.keys(record_obj).forEach(timestamp => {
        Object.keys(record_obj[timestamp]).forEach(item_type => {
          Object.keys(record_obj[timestamp][item_type]).forEach(item_lan => {
            Object.keys(record_obj[timestamp][item_type][item_lan]).forEach(tag => {
              if(!recording_tags.includes(tag)) recording_tags.push(tag);
            });
          });
        });
      });

      const file_name = Date.now()
      add_tags_entries_to_file(recording_tags, file_name, 'cold_storage_trends_records')

      write_stat_to_cold_storage(record_obj, 'trends_stats_history', 'cold_storage_trends_records', true, file_name)
    }
  }
}

async function get_old_trends_history_data(start_time, end_time, keywords, filter_type, filter_languages, filter_states, filter_object_types){
  const all_selected_cold_storage_request_trends_files = data['cold_storage_trends_records'].filter(function (time) {
    return (parseInt(time) >= parseInt(start_time) && parseInt(time) <= parseInt(end_time))
  });

  const selected_cold_storage_request_trends_files = await filter_provided_entry_files_for_tags_specified('cold_storage_trends_records', all_selected_cold_storage_request_trends_files, keywords)

  console.log('get_old_trends_history_data', 'selected_cold_storage_request_trends_files', selected_cold_storage_request_trends_files)

  var selected_cold_storage_request_trend_obj = {}
  const keys = Object.keys(upload_view_trends_data)
  if(keys.length > 0){
    keys.forEach(timestamp => {
      if(parseInt(timestamp) >= parseInt(start_time) && parseInt(timestamp) <= parseInt(end_time)){
        selected_cold_storage_request_trend_obj[timestamp] = structuredClone(upload_view_trends_data[timestamp])
      }
    });
  }

  const filter_function = (selected_object) => {
    const timestamp_ids = Object.keys(selected_object)
    timestamp_ids.forEach(timestamp_id => {
      const types = Object.keys(selected_object[timestamp_id])
      types.forEach(type => {
        const languages = Object.keys(selected_object[timestamp_id][type])
        languages.forEach(language => {
          const original = selected_object[timestamp_id][type][language]
          const filtered = keywords.length > 0 ? Object.fromEntries(
            Object.entries(original).filter(([key, _]) =>
              keywords.includes(key)
            )
          ) : structuredClone(original);

          if(filter_states.length > 0){
            Object.keys(filtered).forEach(tag => {
              const filtered_by_states = Object.fromEntries(
                Object.entries(filtered[tag]).filter(([key, _]) =>
                  filter_states.includes(key)
                )
              )
              filtered[tag] = filtered_by_states;
            });
          }
          if(filter_object_types.length > 0){
            Object.keys(filtered).forEach(tag => {
              Object.keys(filtered[tag]).forEach(state => {
                  const filtered_by_object_type = Object.fromEntries(
                    Object.entries(filtered[tag][state]).filter(([key, _]) =>
                      filter_object_types.includes(key)
                    )
                );
                filtered[tag][state] = filtered_by_object_type;
              });
            });
          }
          
          selected_object[timestamp_id][type][language] = filtered
          if(filter_languages.length > 0 && !filter_languages.includes(language)){
            delete selected_object[timestamp_id][type][language]
          }
        });
        if(filter_type != '' && type != filter_type){
          delete selected_object[timestamp_id][type]
        }
      });
    });
    return selected_object
  }

  console.log('get_old_trends_history_data', 'selected_cold_storage_request_trend_obj', selected_cold_storage_request_trend_obj)

  selected_cold_storage_request_trend_obj = filter_function(selected_cold_storage_request_trend_obj)

  let count = 0
  for(var i=0; i<selected_cold_storage_request_trends_files.length; i++){
    const focused_file = selected_cold_storage_request_trends_files[i]
    const write = async () => {
      const object = await read_file(focused_file, 'trends_stats_history')
      Object.assign(selected_cold_storage_request_trend_obj, filter_function(object));
      count++
    }
    write()
  }

  await new Promise(resolve => {
    const checkReady = () => {
      if (count == selected_cold_storage_request_trends_files.length) {
        resolve();
      } else {
        setTimeout(checkReady, 100);
      }
    };
    checkReady();
  });

  console.log('get_old_trends_history_data', 'selected_cold_storage_request_trend_obj', 'after file reads', selected_cold_storage_request_trend_obj)

  return selected_cold_storage_request_trend_obj
}

function trim_block_record_data(){
  const difference = (isNaN(data['block_record_sync_time_limit']) || data['block_record_sync_time_limit'] > (530*24*60*60)) ? (530*24*60*60) : data['block_record_sync_time_limit']
  const cutoff_timestamp = (Date.now() / 1000) - difference
  if(data[e5]['block_hashes'] == null){
    return;
  }
  const block_numbers = Object.keys(data[e5]['block_hashes'])
  block_numbers.forEach(block_number => {
    if(data[e5]['block_hashes'][block_number]['timestamp'] < cutoff_timestamp){
      delete data[e5]['block_hashes'][block_number]
      const block_index = data[e5]['block_hashes']['e'].indexOf(block_number)
      if(block_index != -1){
        data[e5]['block_hashes']['e'].splice(block_index, 1)
      }
    }
  });
}

/* here */
async function record_https_certificate_info(){
  data['certificate_expiry_time'] = await fetch_current_certificate_expiry()
  get_active_interface((err, interfaceName) => {
    if (err){
      return log_error({stack:err.message})
    }

    get_node_network_speed(interfaceName, (err, result) => {
      if (err){
        return log_error({stack:err.message})
      }
      data['network_interface'] = result.interface
      data['network_speed_in_mbps'] = result.speed
    });
  });
}









function get_node_network_speed(interfaceName, callback) {
  exec(`ethtool ${interfaceName}`, (err, stdout, stderr) => {
    if (err || stderr) {
      return callback(new Error(`Failed to get speed for ${interfaceName}`));
    }

    const match = stdout.match(/Speed:\s+(\d+)\s*Mb\/s/);
    if (match) {
      const speedMbps = parseInt(match[1], 10);
      return callback(null, { interface: interfaceName, speed: speedMbps });
    }

    return callback(new Error(`Speed not detected for ${interfaceName}`));
  });
}

function get_active_interface(callback) {
  exec('ip route get 8.8.8.8', (err, stdout, stderr) => {
    if (err || stderr) {
      return callback(new Error('Failed to get network interfaces'));
    }
    const match = stdout.match(/dev\s+(\S+)/);
    if (match) {
      const iface = match[1];
      return callback(null, iface);
    } else {
      return callback(new Error('No active network interface found'));
    }
  });
}

async function get_network_usage_info(){
  var isloading = true;
  var return_data = {};
  const used_network_interface = data['network_interface'] || 'ens3';
  const network_speed_in_mbps = data['network_speed_in_mbps']
  if(used_network_interface == null){
    return return_data
  }
  exec(`ifstat -i ${used_network_interface} 1 1`, (error, stdout, stderr) => {
    if (error) return log_error({stack:error.message})
    if (stderr) return log_error({stack:stderr})

    const lines = stdout.trim().split('\n');
    const dataLine = lines[2]; // First line is header, second is labels, third is data
    const [rx, tx] = dataLine.trim().split(/\s+/).map(parseFloat);

    const used_download_speed_in_mbps = (rx * 0.008).toFixed(2);
    const used_upload_speed_in_mbps = (tx * 0.008).toFixed(2);
    const utilization = ((used_download_speed_in_mbps+used_upload_speed_in_mbps) / network_speed_in_mbps) * 100;

    return_data = {'received': rx, 'transmitted':tx, 'utilization':utilization}
    isloading = false;
  });

  while (isloading == true) {
    if (isloading == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }
  return return_data
}

function get_total_traffic_stream_info_and_delete_old_data(){
  const totals = trafficHistory.reduce((sum, entry) => {
      sum.sent += entry.sent;
      sum.received += entry.received;
      return sum;
    },
    { sent: 0, received: 0 }
  );

  trafficHistory = []
  return totals
}







async function record_public_key_for_use(){
  const server_key = data['key']
  const e5 = 'E25'
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  var hash = web3.utils.keccak256(server_key.toString()).slice(34)
  const private_key_to_use = crypto.createHash("sha256").update(hash).digest(); // 32 bytes
  var provided_server_keys = nacl.box.keyPair.fromSecretKey(new Uint8Array(private_key_to_use));
  server_keys = { secretKey: provided_server_keys.secretKey.slice(0, 32), publicKey: provided_server_keys.publicKey }
  server_public_key = uint8ToBase64(new Uint8Array(server_keys.publicKey))

  // var private_key_to_use = Buffer.from(hash)
  // const publicKeyA = await ecies.getPublic(private_key_to_use);
  // server_public_key = uint8ToBase64(new Uint8Array(publicKeyA))
}

function uint8ToBase64(uint8){
  return Buffer.from(uint8).toString('base64')
}

function base64ToUint8(base64){
  const buf = Buffer.from(base64, 'base64');
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
}

async function register_user_encryption_key(user_temp_hash, encrypted_key, ip_address){
  if(userKeysMap.get(user_temp_hash.toString()) != null){
    return { success: false, message: 'user hash already registered', existing: true }
  }
  try{
    // const private_key_to_use = Buffer.from(server_public_key, 'base64')
    // const encrypted_key_as_uint8array = base64ToUint8(encrypted_key)
    // const my_key = await ecies.decrypt(private_key_to_use, encrypted_key_as_uint8array)
    // const user_key = my_key.toString()

    const private_key_to_use = new Uint8Array(server_keys.secretKey)
    const public_key_to_use = base64ToUint8(user_temp_hash)
    const base64_encoded_cypher = encrypted_key.split('_')[0]
    const nonce_cypher = encrypted_key.split('_')[1]
    const encrypted_key_as_uint8array = base64ToUint8(base64_encoded_cypher)//fine
    const nonce = base64ToUint8(nonce_cypher)//fine

    const decrypted = nacl.box.open(encrypted_key_as_uint8array, nonce, public_key_to_use, private_key_to_use);
    
    const decoder = new TextDecoder();
    const user_key = decoder.decode(new Uint8Array(decrypted));

    userKeysMap.set(user_temp_hash.toString(), { 'key': user_key, 'ip':ip_address, 'time':Date.now() })
    return { success: true, message: '' }
  }
  catch(e){
    console.log(e)
    return { success: false, message: e.toString() }
  }
}









async function process_request_params(data, ip_address){
  try{
    const return_obj = {}
    if(data['privacy_signature'] != null && data['privacy_signature'] != 'e'){
      const encrypted_signature_data_array = decodeURIComponent(data['privacy_signature']).split('|')
      const registered_user = encrypted_signature_data_array[0]
      if(userKeysMap.get(registered_user) == null /* || userKeysMap.get(registered_user)['ip'] != ip_address */){
        return data
      }
      return_obj['registered_user'] = registered_user
      const keys = Object.keys(data)
      for(var k=0; k<keys.length; k++){
        const key = keys[k]
        if(key == 'privacy_signature' && data[key] != 'e'){
          const encrypted_signature = encrypted_signature_data_array[1]
          if(userKeysMap.get(registered_user) != null){
            const registered_users_key = userKeysMap.get(registered_user)['key']
            return_obj[key] = await decrypt_secure_data(encrypted_signature, registered_users_key)
            return_obj['registered_users_key'] = registered_users_key
          }
        }
        else if(key != 'privacy_signature'){
          if(userKeysMap.get(registered_user) != null){
            const registered_users_key = userKeysMap.get(registered_user)['key']
            return_obj[key] = await decrypt_secure_data(decodeURIComponent(data[key]), registered_users_key)
            return_obj['registered_users_key'] = registered_users_key
          }
        }
      }
      update_registered_user_time(registered_user)
    }
    else{
      return data
    }
    return return_obj
  }
  catch(e){
    console.log(e)
    return data
  }
}

function update_registered_user_time(registered_user){
  let obj = userKeysMap.get(registered_user);
  obj['time'] = Date.now()
}

async function process_request_body(data){
  const registered_user = data['registered_user']
  if(registered_user == null || userKeysMap.get(registered_user) == null){
    return data
  }
  try{
    const registered_users_key = userKeysMap.get(registered_user)['key']
    const return_obj = JSON.parse(await decrypt_secure_data(data['encrypted_data'], registered_users_key));
    update_registered_user_time(registered_user)
    return return_obj
  }
  catch(e){
    console.log(e)
    return data
  }
}

global.fetch = async (url, options = {}) => {
  const startTime = Date.now();

  // Measure request body size (sent bytes)
  let sentBytes = 0;
  if (options.body) {
    if (typeof options.body === "string") {
      sentBytes = Buffer.byteLength(options.body);
    } 
    else if (Buffer.isBuffer(options.body)) {
      sentBytes = options.body.length;
    }
  }

  const response = await originalFetch(url, options);

  // Measure received bytes
  const buffer = await response.clone().arrayBuffer();
  const receivedBytes = buffer.byteLength;

  trafficHistory.push({ time: startTime, sent: sentBytes, received: receivedBytes, url });

  return response; // still return usable Response
};

function set_endpoint_ids(){
  const endpoints = ['tags', 'title', 'restore', 'register', 'traffic_stats', 'trends', 'new_e5',
     'update_provider', 'update_content_gateway', 'delete_e5', 'backup', 'update_iteration', 'boot', 
     'boot_storage', 'reconfigure_storage', 'store_files', 'reserve_upload', 'upload', 
     'account_storage_data', 'store_data', 'streams', 'count_votes', 
     'subscription_income_stream_datapoints', 'creator_group_payouts', 'delete_file', 'stream_logs', 
     'update_certificates', 'update_nodes', 'run_transaction', 'run_contract_call', 'pre_launch_fetch', 
     'pre_fetch_object_data', 'delete_files', 'socket_data_fetch', 'accounts_in_room', 'tag_prices', 
     'user_obligations', 'user_vote_weight', 'save_subscription', 'resync', 'events_post',
     'bulk_translate', 'contract_obligation_info'];

  for(var end=0; end<endpoints.length; end++){
    const endpoint = endpoints[end]
    endpoint_info[endpoint] = makeid(35)
  }
  endpoint_info['events'] = 'events'
  endpoint_info['data'] = 'data'
  endpoint_info['subscription'] = 'subscription'
  endpoint_info['itransfers'] = 'itransfers'
  endpoint_info['bill_payments'] = 'bill_payments'
  endpoint_info['marco'] = 'marco'
  endpoint_info['stream_file'] = 'stream_file'
  endpoint_info['token_price'] = 'token_price'
  endpoint_info['coin_and_externals_data'] = 'coin_and_externals_data'
  endpoint_info['send_signature_request'] = 'send_signature_request'
  endpoint_info['send_prepurchase_transaction'] = 'send_prepurchase_transaction'
  endpoint_info['sync_socket_data'] = 'sync_socket_data'
  endpoint_info['root_data'] = 'root_data'
  endpoint_info['get_address_prepurchase_balance'] = 'get_address_prepurchase_balance'
}

set_endpoint_ids()









function set_up_file_watch_times(){
  const cold_storage_trends_records = data['cold_storage_trends_records'] || []
  const cold_storage_memory_stats = data['cold_storage_memory_stats'] || []

  cold_storage_trends_records.forEach(file_name => {
    const file_path = `trends_stats_history/${file_name}.json`
    watch_specific_file(file_path)
  });

  cold_storage_memory_stats.forEach(file_name => {
    const file_path = `memory_stats_history/${file_name}.json`
    watch_specific_file(file_path)
  });

  const server_file_name = path.basename(require.main.filename)
  watch_specific_file(server_file_name)
}

function watch_specific_file(filePath){
  fs.watchFile(filePath, { interval: 1000 }, (curr, prev) => {
    if (curr.mtime > prev.mtime) {
      log_error({stack:`modification alert!\n file:${filePath}\n Modification time: ${curr.mtime}\n `})
    }
  });
}

async function set_up_ssh_login_requests(){
  const possible_files = ['/var/log/auth.log', '/var/log/secure', '/var/log/messages'];
  for(var i=0; i<possible_files.length; i++){
    const focused_file = possible_files[i]
    const is_file_accessible = await check_if_log_file_exists(focused_file)
    if(is_file_accessible == true){
      read_and_record_ssh_access_events(focused_file)
    }
  }
}

function read_and_record_ssh_access_events(log_file){
  const stream = fs.createReadStream(log_file, { encoding: "utf8", flags: "r" });
  const rl = readline.createInterface({ input: stream });

  rl.on("line", (line) => {
    const date = new Date().toUTCString()
    if (line.includes("Accepted")) {
      log_error({stack:`[SSH LOGIN]!\n time:${date}\n ${line}`})
    } 
    else if (line.includes("Failed password")) {
      log_error({stack:`[SSH FAILED]!\n time:${date}\n ${line}`})
    }
  });
}

async function get_all_login_access_time_info(){
  var isloading = true;
  var object_data = ''
  exec("last", (err, stdout) => {
    if (err){
      log_error(err)
    }
    else{
      object_data = stdout
    }
    isloading = false;
  });

  while (isloading == true) {
    if (isloading == false) break
    await new Promise(resolve => setTimeout(resolve, 700))
  }

  return object_data
}






function get_contract_abi_and_address_from_id(contract_id, e5){
  const abi_obj = {
    'E5': E5_CONTRACT_ABI,
    'E52': E52_CONTRACT_ABI,
    'F5': F5_CONTRACT_ABI,
    'G5': G5_CONTRACT_ABI,
    'G52': G52_CONTRACT_ABI,
    'H5': H5_CONTRACT_ABI,
    'H52': F5_CONTRACT_ABI,
  }
  const address_obj = {
    'E5': data[e5]['addresses'][0],
    'E52': data[e5]['addresses'][1],
    'F5': data[e5]['addresses'][2],
    'G5': data[e5]['addresses'][3],
    'G52': data[e5]['addresses'][4],
    'H5': data[e5]['addresses'][5],
    'H52': data[e5]['addresses'][6],
  }
  return { abi: abi_obj[contract_id], address: address_obj[contract_id] }
}

async function calculate_price_info_for_specified_tokens(token_ids, filter_start, filter_end){
  const return_data = { invalid:[], missing:[] }
  for(var i=0; i<token_ids.length; i++){
    const focused_token_id = token_ids[i]
    if(!focused_token_id.includes(':') || countChar(focused_token_id, ':') > 1){
      return_data.invalid.push(focused_token_id)
      continue;
    }
    const token_e5 = focused_token_id.split(':')[0].toUpperCase()
    const token_id = focused_token_id.split(':')[1]

    if(!data['e'].includes(token_e5) || isNaN(token_id) || parseInt(token_id) < 1000 || object_types[token_e5][parseInt(token_id)] != 31/* 31(exchange_object) */){
      return_data.missing.push(focused_token_id)
      continue;
    }

    const all_exchange_ratio_data = await filter_events(token_e5, 'H5', 'e1', { p1/* target_id */: token_id}, {})

    if(all_exchange_ratio_data.length < 2){
      return_data.missing.push(focused_token_id)
      continue;
    }

    const targeted_exchange_ratio_data = all_exchange_ratio_data.filter(function (event) {
      return (event.returnValues.p9/* timestamp */ >= filter_start && event.returnValues.p9/* timestamp */ <= filter_end)
    })
    const token_type = get_token_type(all_exchange_ratio_data)
    const price_data = []

    targeted_exchange_ratio_data.forEach(event => {
      const input_amount = 1
      const input_reserve_ratio = event.returnValues.p5/* exchange_ratio_x */
      const output_reserve_ratio = event.returnValues.p6/* exchange_ratio_y */
      const price = calculate_price(input_amount, input_reserve_ratio, output_reserve_ratio, token_type)
      price_data.push({'time':event.returnValues.p9/* timestamp */, 'price':price})
    });

    if(token_type == 3 && all_exchange_ratio_data.length > 0){
      const initial_supply = bigInt(all_exchange_ratio_data[0].returnValues.p5/* updated_exchange_ratio_x */).plus(bigInt(all_exchange_ratio_data[0].returnValues.p8/* amount */))
      const total_minted_as_auth = await get_total_minted_as_auth(token_id, token_e5, filter_end)
      const final_supply = bigInt(initial_supply).plus(total_minted_as_auth)

      return_data[focused_token_id] = { 'price_change_history':price_data, 'total_supply': final_supply, 'token_type': token_type }
    }
    else if(token_type == 5 && targeted_exchange_ratio_data.length > 0){
      const latest_exchange_ratio_event = targeted_exchange_ratio_data[targeted_exchange_ratio_data.length -1]
      const input_amount = latest_exchange_ratio_event.returnValues.p7/* parent_tokens_balance */
      const input_reserve_ratio = latest_exchange_ratio_event.returnValues.p5/* exchange_ratio_x */
      const output_reserve_ratio = latest_exchange_ratio_event.returnValues.p6/* exchange_ratio_y */
      const final_supply = calculate_price(input_amount, input_reserve_ratio, output_reserve_ratio, token_type);

      return_data[focused_token_id] = { 'price_change_history':price_data, 'total_supply': final_supply, 'token_type': token_type }
    }
  }

  return return_data
}

function countChar(str, char) {
  return str.split(char).length - 1;
}

async function get_total_minted_as_auth(token_id, e5, filter_end){
  const all_auth_mint_data = await filter_events(e5, 'H52', 'power', { p1/* target_id */: token_id, p2/* action */: 2/* depth_auth_mint */}, null)

  const targeted_auth_mint_data = all_auth_mint_data.filter(function (event) {
    return (event.returnValues.p7/* timestamp */ <= filter_end)
  })

  var total = bigInt(0)
  targeted_auth_mint_data.forEach(event => {
    total = bigInt(total).plus(get_actual_number(event.returnValues.p5/* amount */, event.returnValues.p4/* depth_val */))
  });
  return total
}

function get_token_type(all_exchange_ratio_data){
  if(all_exchange_ratio_data.length >= 2){
    const first_event = all_exchange_ratio_data[0]
    const last_event = all_exchange_ratio_data[1]
    if(first_event.returnValues.p6/* updated_exchange_ratio_y */ == last_event.returnValues.p6/* updated_exchange_ratio_y */){
      return 5
    }
    else{
      return 3
    }
  }
  else{
    return 5
  }
}

function calculate_price(input_amount, input_reserve_ratio, output_reserve_ratio, token_type){
  if(token_type == 3){
      var price = (bigInt(input_amount).times(bigInt(output_reserve_ratio))).divide(bigInt(input_reserve_ratio).plus(input_amount))
      if(price == 0){
          price = (input_amount * output_reserve_ratio) / (input_reserve_ratio + input_amount)
      }
      return price
  }else{
      var price = (bigInt(input_amount).times(bigInt(output_reserve_ratio))).divide(bigInt(input_reserve_ratio))
      if(price == 0){
          price = (input_amount * output_reserve_ratio) / (input_reserve_ratio)
      }
      return price
  }
}

async function encrypt_call_result(result_string, key){
  if(key == null || key == '') return result_string;
  return await encrypt_secure_data(result_string, key)
}










async function load_object_data(all_events, known_hashes){
  const hashes = []
  for(var i=0; i<all_events.length; i++){
    var objects_event = all_events[i]
    if(objects_event.length != 0){
      var ecid = objects_event[objects_event.length - 1].returnValues.p4
      if(ecid != 'e3' && ecid != 'e2' && ecid != 'e1' && ecid != 'e'){
        try{
          var cid = ecid
          var option = 'in'
          if(ecid.includes('.')){
            var split_cid_array = ecid.split('.');
            option = split_cid_array[0]
            cid = split_cid_array[1]
          }
          var id = cid;
          var internal_id = ''
          if(cid.includes('_')){
            var split_cid_array2 = cid.split('_');
            id = split_cid_array2[0]
            internal_id = split_cid_array2[1]
          }
          if(!hashes.includes(id) && !known_hashes.includes(id)) hashes.push(id)
        }catch(e){
          console.log(e)
        }
      }
    }
  }
  return await fetch_hashes_from_file_storage_or_memory(hashes)
}

function check_if_error_log_file_exists(file){
  var log_files = fs.existsSync('./logs/') ? fs.readdirSync('./logs/') : []
  return log_files.includes(file)
}

function get_indexing_hash_data(e5, content_channeling){
  if(content_channeling.startsWith('0x')){
    return content_channeling
  }
  const provider = data[e5]['url'] == null ? data[e5]['web3'] : data[e5]['web3'][data[e5]['url']]
  const E5_address = data[e5]['addresses'][0]
  const web3 = new Web3(provider);
  
  if(E5_address =='0xF3895fe95f423A4EBDdD16232274091a320c5284'){
    return web3.utils.keccak256('en').toString()
  }
  return web3.utils.keccak256(content_channeling).toString()
}

async function process_app_launch_data(event_fetches, target_address, content_channeling, max_post_bulk_load_count, known_hashes, specific_e5s_targeted, launch_state){
  const all_supported_e5s = data['e']
  const all_return_data = {}
  const hashes_to_fetch = []
  const all_data = {}
  var all_concatenated_data = []
  var account_exists = false;
  const all_minted_certificates = []
  for(var i=0; i<all_supported_e5s.length; i++){
    const return_data = {}
    const e5 = all_supported_e5s[i]
    if(specific_e5s_targeted.length > 0 && !specific_e5s_targeted.included_cids(e5)){
      continue;
    }
    
    const addresses_transactions = await filter_events(e5, 'E5', 'e4', { p2/* sender_address */: target_address }, {})
    const e5_account_id = addresses_transactions.length > 0 ? addresses_transactions[0].returnValues.p1 : 0
    // const e5_account_id = Object.keys(data['data_indexes'][e5]['all_users']).find(
    //   account_id => data['data_indexes'][e5]['all_users'][account_id]['address'] == target_address
    // );
    if(e5_account_id != 0){
      account_exists = true
      return_data['account_id'] = e5_account_id
      return_data['account_data'] = await fetch_objects_in_specific_files([e5_account_id], 29/* 29(account_obj_id) */, e5)
    }
    return_data['contract_addresses'] = data[e5]['addresses']
    return_data['boot_time'] = data['data_indexes'][e5]['boot_time']
    return_data['transaction_height'] = data['data_indexes'][e5]['transaction_height']
    return_data['E5_balance'] = data['data_indexes'][e5]['E5_balance']
    return_data['token_balances'] = data['data_indexes'][e5]['token_balances']
    const my_state_exchanges = data['object_targeted_states'] != null && data['object_targeted_states'][e5] != null ? Object.keys(data['object_targeted_states'][e5]).filter(key => data['object_targeted_states'][e5][key].includes(launch_state)) : [];

    if(e5_account_id != 0){
      const exchanges_to_load_first = await load_accounts_exchange_interactions_data(e5_account_id, e5)
      exchanges_to_load_first.forEach(exchange_id => {
        if(!my_state_exchanges.includes(exchange_id)){
          my_state_exchanges.push(exchange_id)
        }
      });
    }
    if(!my_state_exchanges.includes(3)){
      my_state_exchanges.push(3)
    }
    if(!my_state_exchanges.includes(5)){
      my_state_exchanges.push(5)
    }
    const all_exchange_ids = Object.keys(object_types[e5]).filter(key => object_types[e5][key] == 31/* 31(token_exchange) */);
    all_exchange_ids.forEach(exchange_id => {
      if(data['object_targeted_states'] != null && data['object_targeted_states'][e5] != null){
        if(data['object_targeted_states'][e5][exchange_id] == null){
          if(!my_state_exchanges.includes(exchange_id)){
            my_state_exchanges.push(exchange_id)
          }
        }
      }else{
        if(!my_state_exchanges.includes(exchange_id)){
          my_state_exchanges.push(exchange_id)
        }
      }
    });

    return_data['created_token_data'] = await fetch_objects_in_specific_files(my_state_exchanges, 31/* 31(token_exchange) */, e5)
    return_data['e_token_balance_data'] = data['data_indexes'][e5]['e_token_balance_data']
    return_data['main_contracts'] = data['data_indexes'][e5]['created_contract_data'][2]
    return_data['primary_account_transaction_data'] = data['data_indexes'][e5]['primary_account_transaction_data']

    const indexing_hash = get_indexing_hash_data(e5, content_channeling)

    for(var t=0; t<event_fetches.length; t++){
      const focused_event_fetch = event_fetches[t]
      const fetch_identifier = focused_event_fetch['identifier'].trim()
      const ignore = focused_event_fetch['ignore']
      const fetch_last_data = focused_event_fetch['fetch_last_data'] // last, all, none
      const event_fetch_data_params = focused_event_fetch['fetch_params']
      const requested_contract = event_fetch_data_params['requested_contract'].trim()
      const requested_event_id = event_fetch_data_params['requested_event_id'].trim()
      const filter = event_fetch_data_params['filter']
      var should_run_filter = true;
      Object.keys(filter).forEach(filter_target => {
        if(filter[filter_target] == '%%account%%'){
          filter[filter_target] = e5_account_id
          if(e5_account_id == null){
            should_run_filter = false
          }
        }
        else if(filter[filter_target] == '%%index_hash%%'){
          filter[filter_target] = indexing_hash
        }
      });
      const from_filter = event_fetch_data_params['from_filter'] || {}
      const fetch_last_data_p_pos = event_fetch_data_params['fetch_last_data_p_pos'] || 'p4'
      const filtered_events = (should_run_filter == false || ignore == true) ? [] : await filter_events(e5, requested_contract, requested_event_id, filter, from_filter)
      return_data[fetch_identifier] = filtered_events

      if(fetch_last_data == 'last'){
        //fetch the last data hash for the selected event id
        if(filtered_events.length > 0){
          const latest_event = filtered_events[filtered_events.length - 1];
          const ecid_identifier = latest_event.returnValues[fetch_last_data_p_pos]
          try{
            const content_id = get_data_id_from_ecid(ecid_identifier)
            if(!hashes_to_fetch.includes(content_id) && !known_hashes.includes(content_id)){
              hashes_to_fetch.push(content_id)
            }
          }catch(e){
            log_error(e)
          }
        }
      }
      else if(fetch_last_data == 'all'){
        //fetch all the hashes logged under the selected event id
        filtered_events.forEach(obtained_event => {
          const ecid_identifier = obtained_event.returnValues[fetch_last_data_p_pos]
          try{
            const content_id = get_data_id_from_ecid(ecid_identifier)
            if(!hashes_to_fetch.includes(content_id) && !known_hashes.includes(content_id)){
              hashes_to_fetch.push(content_id)
            }
          }catch(e){
            log_error(e)
          }
        });
      }
    }

    return_data['nitro_objects_data'] = await get_app_launch_object_data(indexing_hash, 21/* 21(nitro_object) */, e5, e5_account_id, max_post_bulk_load_count, known_hashes)

    return_data['nitro_alias_data'] = await fetch_object_author_alias_event_data(return_data['nitro_objects_data']['created_object_events'], 'p5', max_post_bulk_load_count, e5)

    return_data['job_objects_data'] = await get_app_launch_object_data(indexing_hash, 17/* 17(job_object) */, e5, e5_account_id, max_post_bulk_load_count, known_hashes)

    return_data['job_alias_data'] = await fetch_object_author_alias_event_data(return_data['job_objects_data']['created_object_events'], 'p5', max_post_bulk_load_count, e5)


    return_data['exchange_objects_data'] = await get_app_launch_object_data(indexing_hash, 31/* token_exchange */, e5, e5_account_id, max_post_bulk_load_count, known_hashes, my_state_exchanges)

    return_data['exchange_alias_data'] = await fetch_object_author_alias_event_data(return_data['exchange_objects_data']['created_object_events'], 'p3', max_post_bulk_load_count, e5)

    return_data['obligation_data'] = await get_accounts_obligation_history_data(1772477290, Date.now(), [], [], [e5_account_id+e5])

    if(e5_charts_data_object[e5] == null || e5_charts_data_object[e5]['time'] < Date.now()-(1000*60*23)){
      //generate new data
      const translation_object = {'transactions': 'transactions'}
      try{
        const e5_chart_data = await get_e5_chart_data(e5, translation_object)
        e5_charts_data_object[e5] = {'data': e5_chart_data, 'time':Date.now()}
        return_data['e5_charts_data'] = e5_chart_data
      }catch(e){
        log_error(e)
      }
      
    }else{
      return_data['e5_charts_data'] = e5_charts_data_object[e5]['data']
    }

    all_data[e5] = await filter_events(e5, 'E52', 'e4', {}, {})
    all_concatenated_data = all_concatenated_data.concat(all_data[e5])
    
    //set the return data under the selected e5
    all_return_data[e5] = return_data


    if(e5_account_id != 0){
      //load the certificates have balances in
      const all_certificate_transfer_events = await filter_events(e5, 'H52', 'e1'/* Transfer */, {p3/* receiver */: e5_account_id}, {});
      const all_certificate_update_balance_events = await filter_events(e5, 'H52', 'e2'/* UpdatedBalance */, {p2/* receiver */: e5_account_id}, {});

      all_certificate_transfer_events.forEach(event_item => {
        const exchange = event_item.returnValues.p1/* exchange */
        const depth = event_item.returnValues.p7/* depth */
        if(exchange > 1000){
          const id = e5+exchange+depth
          if(!all_minted_certificates.includes(id)){
            all_minted_certificates.push(id)
          }
        }
      });
      all_certificate_update_balance_events.forEach(event_item => {
        const exchange = event_item.returnValues.p1/* exchange */
        const depth = event_item.returnValues.p6/* depth */
        if(exchange > 1000){
          const id = e5+exchange+depth
          if(!all_minted_certificates.includes(id)){
            all_minted_certificates.push(id)
          }
        }
      });
    }
  }

  for(var i=0; i<all_supported_e5s.length; i++){
    const e5 = all_supported_e5s[i]
    if(specific_e5s_targeted.length > 0 && !specific_e5s_targeted.included_cids(e5)){
      continue;
    }
    all_return_data[e5]['load_traffic_proportion_data'] = load_traffic_proportion_data(all_data[e5], all_concatenated_data, e5)
  }
  const socket_targets = account_exists == false ? ['jobs'] : 
  [
    'jobs', 
    'open_signature_request|'+target_address, 
    'open_signature_response|'+target_address, 
    'call_invites|'+target_address, 
    'ether_coin_request|'+target_address, 
    'pre_purchase_request|'+target_address, 
    'direct_message|'+target_address, 
    'tags|'+target_address, 
    'mempool_notification|'+target_address,
    'lock_unlock_wallet|'+target_address, 
    'my_commented_list|'+target_address,
    'job_application|'+target_address,
    'bag_application|'+target_address,
  ]

  all_return_data['socket_objects_data'] = await get_socket_data(socket_targets, Date.now() -
  (52*7*24*60*60*1000), [], [], [], [], '', '', '', '', 1024*153, Date.now())

  const view_targets = ['follow_account', 'unfollow_account', 'repost_object_event', 
  'object_views', 'obligation_subscription']

  all_return_data['socket_view_objects_data'] = await get_socket_data(view_targets,
  1771762377000, [], [target_address], [], [], '', '', '', '', 1024*153, Date.now())

  if(all_minted_certificates.length > 0) {
    all_return_data['certificate_assessment_data'] = await get_socket_data(['certificate_assessment'], 1771762377000, all_minted_certificates, [], [], [], '', '', '', '', 1024*153, Date.now())
  }

  const hash_data = await fetch_hashes_from_file_storage_or_memory(hashes_to_fetch)

  return { hash_data, all_return_data }
}

function get_data_id_from_ecid(ecid){
  if(ecid == 'ar.MY_Kh9i3VhChJuTzo_Cyu6bG6hCvasqzWGfo4oniNnA_1xjiAYxW') return ecid
  if(!ecid.includes('.')){
    return ecid
  }
  var split_cid_array = ecid.split('.');
  var option = split_cid_array[0]
  var cid = split_cid_array[1]

  var included_underscore = false
  var id = cid;
  var internal_id = ''
  if(cid.includes('_')){
    included_underscore = true;
    var split_cid_array2 = cid.split('_');
    id = split_cid_array2[0]
    internal_id = split_cid_array2[1]
  }

  if(id.includes('-')){
    var split_cid_array3 = id.split('-');
    id = split_cid_array3[1]
  }

  return id
}

async function get_app_launch_object_data(indexing_hash, item_type, e5, account, max_post_bulk_load_count, known_hashes, my_state_exchanges){
  var created_object_events = null;

  if(item_type == 31/* token_exchange */){
    created_object_events = await filter_events(e5, 'E5', 'e1', {p2/* object_type */:item_type}, {})
  }
  else if(item_type == 21/* 21(nitro_object) */){
    created_object_events = await filter_events(e5, 'E52', 'e2', {p3/* item_type */: item_type}, {})
  }
  else if(item_type == 17/* 17(job_object) */){
    created_object_events = await filter_events(e5, 'E52', 'e2', {p3/* item_type */: item_type, p1: indexing_hash}, {})
  }

  if(account != 0){
    if(item_type == 31/* token_exchange */){
      const exchanges_to_load_first = await load_accounts_exchange_interactions_data(account, e5)
      var my_posted_events = created_object_events.filter(function (event) {
        return (exchanges_to_load_first.includes(event.returnValues.p1) || my_state_exchanges.includes(event.returnValues.p1))
      })
      created_object_events.forEach(event => {
        if(my_posted_events.find(e => e.returnValues.p1 === event.returnValues.p1) == null){
          my_posted_events.push(event)
        }
      });
      created_object_events = my_posted_events
    }else{
      var my_posted_events = created_object_events.filter(function (event) {
        return (event.returnValues.p5/* sender_account */ == account)
      })
      created_object_events.forEach(event => {
        if(my_posted_events.find(e => e.returnValues.p2/* item */ === event.returnValues.p2/* item */) == null){
          my_posted_events.push(event)
        }
      });
      created_object_events = my_posted_events
    }
  }

  const p = item_type == 31/* token_exchange */ ? 'p1' : 'p2';
  const object_ids = get_ids_from_events(created_object_events, p).slice(0, max_post_bulk_load_count)

  const hashes_to_fetch = []
  const id_to_hash_mapping = {}
  const e5_ids = []
  const all_object_metadata_events = await filter_events(e5, 'E52', 'e5', {p1/* target_obj_id */: process_array_for_indexer_query(object_ids)}, {})

  for(var i=0; i<object_ids.length; i++){
    const target_id = object_ids[i]
    e5_ids.push(target_id+e5)
    // const object_metadata_events = await filter_events(e5, 'E52', 'e5', {p1/* target_obj_id */: target_id}, {})
    const object_metadata_events = all_object_metadata_events.filter((event) => {
      return (parseInt(event.returnValues.p1/* target_obj_id */) == parseInt(target_id) )
    })

    if(object_metadata_events.length > 0){
      const latest_event = object_metadata_events[object_metadata_events.length - 1];
      const ecid_identifier = latest_event.returnValues.p4
      if(ecid_identifier != 'e3' && ecid_identifier != 'e2' && ecid_identifier != 'e1' && ecid_identifier != 'e'){
        const content_id = get_data_id_from_ecid(ecid_identifier)
        if(!hashes_to_fetch.includes(content_id) && !known_hashes.includes(content_id)){
          hashes_to_fetch.push(content_id)
        }
      }
      id_to_hash_mapping[target_id] = ecid_identifier
    }
  }

  const object_hash_data = await fetch_hashes_from_file_storage_or_memory(hashes_to_fetch)
  const view_data = await get_old_trends_history_data(1771762377000, Date.now(), e5_ids, '', [], [], [])

  return { object_hash_data, created_object_events, id_to_hash_mapping, view_data }
}

function get_ids_from_events(events, p){
  var ids = []
  events.forEach(event_item => {
    var id = event_item.returnValues[p]
    ids.push(id);
  });
  return ids
}

async function load_accounts_exchange_interactions_data(account_id, e5){
  const received_tokens_event_data = await filter_events(e5, 'H52', 'e1', {p3/* receiver */: account_id}, {})
  const update_balance_event_data = await filter_events(e5, 'H52', 'e2', {p2/* receiver */: account_id}, {})
  const stack_depth_swap_event_data = await filter_events(e5, 'H52', 'power', {p3/* receiver */: account_id, p2/* action */:2/* depth_auth_mint */}, {})

  var all_events = [];
  for(var i=0; i<update_balance_event_data.length; i++){
    all_events.push({'event':update_balance_event_data[i], 'action':'Update', 'timestamp':update_balance_event_data[i].returnValues.p4})
  }
  for(var i=0; i<received_tokens_event_data.length; i++){
    all_events.push({'event':received_tokens_event_data[i], 'action':'Received', 'timestamp':received_tokens_event_data[i].returnValues.p5})
  }

  for(var i=0; i<stack_depth_swap_event_data.length; i++){
    all_events.push({'event':stack_depth_swap_event_data[i], 'action':'DepthMint', 'timestamp':stack_depth_swap_event_data[i].returnValues.p7})
  }

  var data = []
  all_events.forEach(token_event => {
    var exchange = token_event['event'].returnValues.p1
    if(!data.includes(exchange)){
      data.push(exchange)
    }
  });

  return data
}






async function get_objects_metadata(created_object_events_mapping, item_type, max_post_bulk_load_count, known_hashes, specific_e5s_targeted){
  const all_supported_e5s = data['e']
  const all_return_data = {}
  for(var i=0; i<all_supported_e5s.length; i++){
    const return_data = {}
    const e5 = all_supported_e5s[i]
    if(specific_e5s_targeted.length > 0 && !specific_e5s_targeted.included_cids(e5)){
      continue;
    }
    const created_object_events = created_object_events_mapping[e5]
    if(created_object_events == null){
      continue;
    }
    var author_p = ''
    if(item_type == 33/* subscription_object */ || item_type == 30/* contract_obj_id */){
      return_data['objects_data'] = await get_subscription_or_contract_object_data_from_indexing_events(created_object_events, item_type, e5, max_post_bulk_load_count, known_hashes)
      author_p = 'p3'
    }
    else if(item_type == 32/* 32(consensus_request) */){
      return_data['objects_data'] = await get_proposal_object_data_from_indexing_events(created_object_events, e5, max_post_bulk_load_count, known_hashes)
      author_p = 'p4'
    }
    else{
      return_data['objects_data'] = await get_object_data_from_indexing_events(created_object_events, item_type, e5, max_post_bulk_load_count, known_hashes)
      author_p = item_type == 25/* 25(storefront_bag_object) */ ? 'p3' : 'p5'
    }
    return_data['alias_data'] = await fetch_object_author_alias_event_data(created_object_events, author_p, max_post_bulk_load_count, e5)

    all_return_data[e5] = return_data
  }

  if(item_type == 18/* 18(post object) */){
    all_return_data['socket_post_objects_data'] = await get_socket_data(['posts'], Date.now() -
    (52*7*24*60*60*1000), [], [], [], [], '', '', '', '', 1024*53, Date.now())
  }
  else if(item_type == 25/* 25(storefront_bag_object) */){
    all_return_data['socket_post_objects_data'] = await get_socket_data(['bags'], Date.now() -
    (52*7*24*60*60*1000), [], [], [], [], '', '', '', '', 1024*53, Date.now())
  }

  return all_return_data
}

async function get_object_data_from_indexing_events(created_object_events, item_type, e5, max_post_bulk_load_count, known_hashes){
  const p = item_type == 25/* 25(storefront_bag_object) */ ? 'p1' : 'p2';
  const object_ids = get_ids_from_events(created_object_events, p).slice(0, max_post_bulk_load_count)

  const hashes_to_fetch = []
  const id_to_hash_mapping = {}
  const e5_ids = []
  const all_object_metadata_events = await filter_events(e5, 'E52', 'e5', {p1/* target_obj_id */: process_array_for_indexer_query(object_ids)}, {})

  for(var i=0; i<object_ids.length; i++){
    const target_id = object_ids[i]
    e5_ids.push(target_id+e5)
    // const object_metadata_events = await filter_events(e5, 'E52', 'e5', {p1/* target_obj_id */: target_id}, {})
    const object_metadata_events = all_object_metadata_events.filter((event) => {
      return (parseInt(event.returnValues.p1/* target_obj_id */) == parseInt(target_id) )
    })

    if(object_metadata_events.length > 0){
      const latest_event = object_metadata_events[object_metadata_events.length - 1];
      const ecid_identifier = latest_event.returnValues.p4
      if(ecid_identifier != 'e3' && ecid_identifier != 'e2' && ecid_identifier != 'e1' && ecid_identifier != 'e'){
        const content_id = get_data_id_from_ecid(ecid_identifier)
        if(!hashes_to_fetch.includes(content_id) && !known_hashes.includes(content_id)){
          hashes_to_fetch.push(content_id)
        }
      }
      id_to_hash_mapping[target_id] = ecid_identifier
    }
  }

  const object_hash_data = await fetch_hashes_from_file_storage_or_memory(hashes_to_fetch)
  const view_data = await get_old_trends_history_data(1771762377000, Date.now(), e5_ids, '', [], [], [])
  return { object_hash_data, id_to_hash_mapping, view_data }
}

async function get_subscription_or_contract_object_data_from_indexing_events(created_object_events, item_type, e5, max_post_bulk_load_count, known_hashes){
  const p = 'p1'
  const object_ids = get_ids_from_events(created_object_events, p).slice(0, max_post_bulk_load_count)
  const object_data = object_ids.length == 0 ? {} : await fetch_objects_in_specific_files(object_ids, item_type, e5)
  // const identifier = item_type == 33/* subscription_object */ ? 'created_subscription_data' : 'created_contract_data'
  // object_ids.forEach(object_id => {
  //   object_data[object_id] = data['data_indexes'][e5][identifier][object_id]
  // });

  const hashes_to_fetch = []
  const id_to_hash_mapping = {}
  const e5_ids = []
  const all_object_metadata_events = await filter_events(e5, 'E52', 'e5', {p1/* target_obj_id */: process_array_for_indexer_query(object_ids)}, {})

  for(var i=0; i<object_ids.length; i++){
    const target_id = object_ids[i]
    e5_ids.push(target_id+e5)
    // const object_metadata_events = await filter_events(e5, 'E52', 'e5', {p1/* target_obj_id */: target_id}, {})
    const object_metadata_events = all_object_metadata_events.filter((event) => {
      return (parseInt(event.returnValues.p1/* target_obj_id */) == parseInt(target_id) )
    })

    if(object_metadata_events.length > 0){
      const latest_event = object_metadata_events[object_metadata_events.length - 1];
      const ecid_identifier = latest_event.returnValues.p4
      if(ecid_identifier != 'e3' && ecid_identifier != 'e2' && ecid_identifier != 'e1' && ecid_identifier != 'e'){
        const content_id = get_data_id_from_ecid(ecid_identifier)
        if(!hashes_to_fetch.includes(content_id) && !known_hashes.includes(content_id)){
          hashes_to_fetch.push(content_id)
        }
      }
      id_to_hash_mapping[target_id] = ecid_identifier
    }
  }

  const object_hash_data = await fetch_hashes_from_file_storage_or_memory(hashes_to_fetch)
  const view_data = await get_old_trends_history_data(1771762377000, Date.now(), e5_ids, '', [], [], [])
  return { object_hash_data, id_to_hash_mapping, object_data, view_data }
}

async function get_proposal_object_data_from_indexing_events(created_object_events, e5, max_post_bulk_load_count, known_hashes){
  const p = 'p1'
  const contract_object_ids = get_ids_from_events(created_object_events, p).slice(0, max_post_bulk_load_count)

  const all_contracts_proposals = await filter_events(e5, 'G5', 'e1', {p1/* target_obj_id */: target_id}, {})

  const my_specific_contracts_proposals = all_contracts_proposals.filter(function (event) {
    return (contract_object_ids.includes(event.returnValues.p1/* contract_id */))
  })

  const object_ids = get_ids_from_events(my_specific_contracts_proposals, 'p2').slice(0, max_post_bulk_load_count)
  const object_data = object_ids.length == 0 ? {} : await fetch_objects_in_specific_files(object_ids, 32/* 32(consensus_request) */, e5)
  // const object_data = {}
  // object_ids.forEach(object_id => {
  //   object_data[object_id] = data['data_indexes'][e5]['created_proposal_data'][object_id]
  // });

  const hashes_to_fetch = []
  const id_to_hash_mapping = {}
  const e5_ids = []
  const all_object_metadata_events = await filter_events(e5, 'E52', 'e5', {p1/* target_obj_id */: process_array_for_indexer_query(object_ids)}, {})

  for(var i=0; i<object_ids.length; i++){
    const target_id = object_ids[i]
    e5_ids.push(target_id+e5)
    // const object_metadata_events = await filter_events(e5, 'E52', 'e5', {p1/* target_obj_id */: target_id}, {})
    const object_metadata_events = all_object_metadata_events.filter((event) => {
      return (parseInt(event.returnValues.p1/* target_obj_id */) == parseInt(target_id) )
    })

    if(object_metadata_events.length > 0){
      const latest_event = object_metadata_events[object_metadata_events.length - 1];
      const ecid_identifier = latest_event.returnValues.p4
      if(ecid_identifier != 'e3' && ecid_identifier != 'e2' && ecid_identifier != 'e1' && ecid_identifier != 'e'){
        const content_id = get_data_id_from_ecid(ecid_identifier)
        if(!hashes_to_fetch.includes(content_id) && !known_hashes.includes(content_id)){
          hashes_to_fetch.push(content_id)
        }
      }
      id_to_hash_mapping[target_id] = ecid_identifier
    }
  }

  const object_hash_data = await fetch_hashes_from_file_storage_or_memory(hashes_to_fetch)
  const view_data = await get_old_trends_history_data(1771762377000, Date.now(), e5_ids, '', [], [], [])
  return { object_hash_data, id_to_hash_mapping, object_data, view_data }
}

async function load_comment_data(all_events, known_hashes){
  const hashes = []
  for(var i=0; i<all_events.length; i++){
    var objects_event = all_events[i]
    if(objects_event.length != 0){
      objects_event.reverse().slice(0, 135).forEach(event_item => {
        var ecid = event_item.returnValues.p4
        if(ecid != 'e3' && ecid != 'e2' && ecid != 'e1' && ecid != 'e'){
          try{
            var cid = ecid
            var option = 'in'
            if(ecid.includes('.')){
              var split_cid_array = ecid.split('.');
              option = split_cid_array[0]
              cid = split_cid_array[1]
            }
            var id = cid;
            var internal_id = ''
            if(cid.includes('_')){
              var split_cid_array2 = cid.split('_');
              id = split_cid_array2[0]
              internal_id = split_cid_array2[1]
            }
            if(id.includes('-')){
              var split_cid_array3 = id.split('-');
              id = split_cid_array3[1]
            }
            if(!hashes.includes(id) && !known_hashes.includes(id)) hashes.push(id)
          }catch(e){
            console.log(e)
          }
        }
      });
    }
  }
  return await fetch_hashes_from_file_storage_or_memory(hashes)
}












async function get_e5_chart_data(e5, translation_object){
  const object_creation_events = await filter_events(e5, 'E5', 'e1', {}, {})
  const all_indexed_events = await filter_events(e5, 'E52', 'e2', {}, {})
  const data_events = await filter_events(e5, 'E52', 'e4', {}, {})
  const metadata_events = await filter_events(e5, 'E52', 'e5', {}, {})
  const run_events = await filter_events(e5, 'E5', 'e4', {}, {})
  const withdraw_events = await filter_events(e5, 'E5', 'e2', {}, {})
  const transfer_events = await filter_events(e5, 'H52', 'e1', {}, {})
  const burn_events = await filter_events(e5, 'H52', 'e1', {p1/* exchange */: 3, p3/* receiver */: 0}, {})
  const update_balance_events = await filter_events(e5, 'H52', 'e2', {}, {})

  const object_creation_events_sorted = {}
  object_creation_events.forEach(event_item => {
    const object_type = event_item.returnValues.p2
    if(object_creation_events_sorted[object_type] == null){
      object_creation_events_sorted[object_type] = []
    }
    object_creation_events_sorted[object_type].push(event_item)
  });

  const e5_chart_data_object = {}

  var focused_item = 33/* subscription_object */
  e5_chart_data_object['show_subscription_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 30/* contract_obj_id */
  e5_chart_data_object['show_contract_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 18/* 18(post object) */
  e5_chart_data_object['show_post_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 36/* 36(type_channel_target) */
  e5_chart_data_object['show_channel_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 17/* 17(job_object) */
  e5_chart_data_object['show_job_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 27/* 27(storefront-item) */
  e5_chart_data_object['show_stores_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)
  
  focused_item = 25/* 25(storefront_bag_object) */
  e5_chart_data_object['show_bag_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 26/* 26(contractor_object) */
  e5_chart_data_object['show_contractor_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 19/* 19(audio_object) */
  e5_chart_data_object['show_audio_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 20/* 20(video_object) */
  e5_chart_data_object['show_video_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 28/* 28(poll-object) */
  e5_chart_data_object['show_poll_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 32/* 32(consensus_request) */
  e5_chart_data_object['show_proposal_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 31/* token_exchange */
  e5_chart_data_object['show_exchange_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  focused_item = 21/* 21(nitro_object) */
  e5_chart_data_object['show_nitro_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(object_creation_events_sorted[focused_item] || [], 'p4'/* timestamp */, translation_object),
    'event_count': object_creation_events_sorted[focused_item] == null ? 0 : object_creation_events_sorted[focused_item].length
  }
  console.log('gotten focused item: ', focused_item)

  e5_chart_data_object['show_data_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(data_events || [], 'p6'/* timestamp */), 
    'average': get_transaction_data_points_as_average(data_events || [], 'p6'/* timestamp */, translation_object),
    'event_count': data_events == null ? 0 : data_events.length
  }
  console.log('gotten focused item: ', 'show_data_transaction_count_chart')

  e5_chart_data_object['show_metadata_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(metadata_events || [], 'p5'/* timestamp */), 
    'average': get_transaction_data_points_as_average(metadata_events || [], 'p5'/* timestamp */, translation_object),
    'event_count': metadata_events == null ? 0 : metadata_events.length
  }
  console.log('gotten focused item: ', 'show_metadata_transaction_count_chart')

  e5_chart_data_object['show_transaction_transaction_count_chart'] = {
    'total': get_post_transaction_count_data_points(run_events || [], 'p8'/* timestamp */), 
    'average': get_transaction_data_points_as_average(run_events || [], 'p8'/* timestamp */, translation_object),
    'event_count': run_events == null ? 0 : run_events.length
  }
  console.log('gotten focused item: ', 'show_transaction_transaction_count_chart')

  e5_chart_data_object['show_transfer_events_chart'] = {
    'total': get_post_transaction_count_data_points(transfer_events || [], 'p5'/* timestamp */), 
    'average': get_transaction_data_points_as_average(transfer_events || [], 'p5'/* timestamp */, translation_object),
    'event_count': transfer_events == null ? 0 : transfer_events.length
  }
  console.log('gotten focused item: ', 'show_transfer_events_chart')

  e5_chart_data_object['get_deflation_amount_data_points'] = {
    'total': get_post_transaction_count_data_points(burn_events || [], 'p5'/* timestamp */), 
    'average': get_transaction_data_points_as_average(burn_events || [], 'p5'/* timestamp */, translation_object),
    'event_count': burn_events == null ? 0 : burn_events.length
  }
  console.log('gotten focused item: ', 'get_deflation_amount_data_points')

  const deposit_withdraw_data = format_deposit_witdraw_ether_events(run_events, withdraw_events)
  e5_chart_data_object['show_deposit_amount_data_chart'] = {
    'total': get_deposit_amount_data_points(deposit_withdraw_data || []),
    'event_count': deposit_withdraw_data == null ? 0 : deposit_withdraw_data.length
  }
  console.log('gotten focused item: ', 'show_deposit_amount_data_chart')

  e5_chart_data_object['show_update_balance_events_chart'] = {
    'total': get_post_transaction_count_data_points(update_balance_events || [], 'p4'/* timestamp */), 
    'average': get_transaction_data_points_as_average(update_balance_events || [], 'p4'/* timestamp */, translation_object),
    'event_count': update_balance_events == null ? 0 : update_balance_events.length
  }
  console.log('gotten focused item: ', 'show_update_balance_events_chart')

  e5_chart_data_object['filter_transfer_events_for_end_and_spend_transactions2'] = filter_transfer_events_for_end_and_spend_transactions2(transfer_events)
  console.log('gotten focused item: ', 'filter_transfer_events_for_end_and_spend_transactions2')

  e5_chart_data_object['filter_and_sort_channeling_events'] = filter_and_sort_channeling_events(all_indexed_events, e5)
  console.log('gotten focused item: ', 'filter_and_sort_channeling_events')

  
  e5_chart_data_object['get_gas_history_data_points'] = {
    '1h': get_gas_history_data_points(run_events || [], '1h'), 
    '24h': get_gas_history_data_points(run_events || [], '24h'),
    '7d': get_gas_history_data_points(run_events || [], '7d'),
    '30d': get_gas_history_data_points(run_events || [], '30d'),
    '6mo': get_gas_history_data_points(run_events || [], '6mo'),
    'all_time': get_gas_history_data_points(run_events || [], 'all_time'),
  }

  e5_chart_data_object['get_all_contracts_data_points'] = {
    'E5': await filter_and_get_contract_data_points(e5, 'E5'),
    'E52': await filter_and_get_contract_data_points(e5, 'E52'),
    'F5': await filter_and_get_contract_data_points(e5, 'F5'),
    'G5': await filter_and_get_contract_data_points(e5, 'G5'),
    'G52': await filter_and_get_contract_data_points(e5, 'G52'),
    'H5': await filter_and_get_contract_data_points(e5, 'H5'),
    'H52': await filter_and_get_contract_data_points(e5, 'H52'),
  }

  const end_spend_transfer_events = filter_transfer_events_for_end_and_spend_transactions(transfer_events)
  const end_spend_transfer_events_total = end_spend_transfer_events.end_events.length + end_spend_transfer_events.spend_events.length
  const end_percentage = round_off((end_spend_transfer_events.end_events.length / end_spend_transfer_events_total) * 100)
  const spend_percentage = round_off((end_spend_transfer_events.spend_events.length / end_spend_transfer_events_total) * 100)

  e5_chart_data_object['render_end_to_spend_use_ratio'] = {'end_percentage': end_percentage, 'spend_percentage': spend_percentage, 'total': end_spend_transfer_events_total}

  console.log('gotten focused item: ', 'filter_transfer_events_for_end_and_spend_transactions')
  
  return e5_chart_data_object
}

function get_post_transaction_count_data_points(events, time_p){
  var point_data = []
  var data_time_mapping = {}
  try{
    for(var i=0; i<events.length; i++){
      if(i==0){
        point_data.push(1)
      }
      else{
        point_data.push(parseInt(point_data[point_data.length-1]) + (1))
      }
      data_time_mapping[point_data.length-1] = events[i].returnValues[time_p]

      if(i==events.length-1){
        var diff = Date.now()/1000 - parseInt(events[i].returnValues[time_p])
        var t_diff = parseInt(events[i].returnValues[time_p])+0;
        for(var t=0; t<diff; t+=(60*30)){
          point_data.push(point_data[point_data.length-1]) 
          t_diff+=(60*30)
          data_time_mapping[point_data.length-1] = t_diff     
        }
      }
      else{
        var diff = parseInt(events[i+1].returnValues[time_p]) - parseInt(events[i].returnValues[time_p])
        var t_diff = parseInt(events[i].returnValues[time_p])+0;
        for(var t=0; t<diff; t+=(60*30)){
          point_data.push(point_data[point_data.length-1])  
          t_diff+=(60*30)
          data_time_mapping[point_data.length-1] = t_diff  
        }
      }
    }
  }catch(e){
    log_error(e)
  }


  const slice_pos = Math.floor(point_data.length * 0.25)
  point_data = point_data.slice(slice_pos)
  const chart_starting_time = parseInt(data_time_mapping[slice_pos]) * 1000

  

  var xVal = 1, yVal = 0;
  var dps = [];
  var noOfDps = 100;
  var factor = Math.round(point_data.length/noOfDps) +1;
  // var noOfDps = data.length
  for(var i = 0; i < noOfDps; i++) {
      yVal = point_data.length > 0 ? point_data[factor * xVal] : 0
      // yVal = data[i]
      if(yVal != null){
          if(i%(Math.round(noOfDps/3)) == 0 && i != 0){
            dps.push({x: xVal,y: yVal, indexLabel: ""+format_account_balance_figure(yVal)});//
          }else{
            dps.push({x: xVal, y: yVal});//
          }
          xVal++;
      }
      
  }


  return { dps, chart_starting_time, interval_figure: get_transaction_count_interval_figure(events) }
}

function get_transaction_count_interval_figure(events){
  return events.length
}

function get_transaction_data_points_as_average(events, time_p, translation_object){
  const return_data_object = {}
  const filter_period = (1000*60*60*24*7*72)
  events.forEach(event_item => {
      const event_time = parseInt(event_item.returnValues[time_p])
      if(event_time > filter_period/1000){
        const pos = (Math.floor(event_time/(60*60*3)))*(60*60*3)
        if(return_data_object[pos] == null){
          return_data_object[pos] = []
        }
        return_data_object[pos].push(event_item)
      }
  });

  return get_steaming_stats_data_points(return_data_object, translation_object)
}

function get_steaming_stats_data_points(memory_stats_data, translation_object){
  var point_data = []
  var timestamp_datapoints = Object.keys(memory_stats_data)
  for(var i=0; i<timestamp_datapoints.length; i++){
      const focused_item = memory_stats_data[timestamp_datapoints[i]].length
      point_data.push(focused_item)

      if(i==timestamp_datapoints.length-1){
          var diff = Date.now()/1000 - timestamp_datapoints[i]
          for(var t=0; t<diff; t+=60*60*3){
            if(point_data[point_data.length-1] == 0){
              point_data.push(0)
            }else{
              point_data.push(point_data[point_data.length-1]*0.999)    
            }  
          }
      }
      else{
          var diff = timestamp_datapoints[i+1] - timestamp_datapoints[i]
          for(var t=0; t<diff; t+=60*60*3){
            if(point_data[point_data.length-1] == 0){
              point_data.push(0)
            }else{
              point_data.push(point_data[point_data.length-1]*0.999)    
            }     
          }
      }
  }

  const chart_starting_time = timestamp_datapoints.length == 0 ? (1000*60*60*24) : timestamp_datapoints[0]*1000

  var xVal = 1, yVal = 0, original_y_val = 0;
  var dps = [];
  var largest = 0;
  var noOfDps = 100;
  var factor = Math.round(point_data.length/noOfDps) +1;
  for(var i = 0; i < noOfDps; i++) {
      if(i < 100 && point_data.length > 200 && xVal < 100 && (factor * (xVal+1)) < point_data.length){
          var sum = 0
          var slice = point_data.slice(factor * xVal, factor * (xVal+1))
          for(var j = 0; j < slice.length; j++) {
            sum += slice[j]
          }
          var result = sum / (slice.length)
          original_y_val = result;
          // yVal =  parseInt(bigInt(result).multiply(100).divide(largest))
          yVal = result
      }
      else{
          original_y_val = point_data.length > 0 ? point_data[factor * xVal] : 0
          // yVal = parseInt(bigInt(data[factor * xVal]).multiply(100).divide(largest))
          yVal =  point_data.length > 0 ? point_data[factor * xVal] : 0
      }
      if((largest) < (yVal)){
        largest = (yVal)
      }
      var indicator = Math.round(yVal) +' '+ translation_object['transactions']/* 'transactions' */
      if(yVal != null && !isNaN(yVal)){
          if(i%(Math.round(noOfDps/3)) == 0 && i != 0 && yVal != 0){
              dps.push({x: xVal,y: yVal, indexLabel:""+indicator});//
          }else{
              dps.push({x: xVal, y: yVal});//
          }
          xVal++;
      } 
  }

  // for(var e=0; e<dps.length; e++){
  //     dps[e].y = (dps[e].y) * (100) / (largest)
  //     if(e>97 && dps[e].y == 0){
  //         dps[e].y = dps[e-1].y
  //     }
  // }

  return { dps, largest, chart_starting_time }
}









function format_deposit_witdraw_ether_events(deposit_events, withdraw_events){
  var all_events = []
  deposit_events.forEach(event => {
    if(!bigInt(event.returnValues.p6/* msg_value */).equals(0)){
      all_events.push({'type':'deposit', 'event':event, 'timestamp':parseInt(event.returnValues.p8/* timestamp */)})
    }
  });

  withdraw_events.forEach(event => {
    all_events.push({'type':'withdraw', 'event':event, 'timestamp':parseInt(event.returnValues.p6/* timestamp */)})
  });

  var sorted_events = sortByAttributeDescending(all_events, 'timestamp')
  return sorted_events.reverse()
}

function sortByAttributeDescending(array, attribute) {
  return array.sort((a, b) => {
      if (a[attribute] < b[attribute]) {
      return 1;
      }
      if (a[attribute] > b[attribute]) {
      return -1;
      }
      return 0;
  });
}

function get_deposit_amount_data_points(events){
  var point_data = []
  var largest_number = bigInt(0)
  var data_time_mapping = {}
  try{
      for(var i=0; i<events.length; i++){
        if(i == 0){
          if(events[i]['type'] == 'deposit'){
            var amount = bigInt(events[i]['event'].returnValues.p6)
            point_data.push(amount)
            if(largest_number.lesser(amount)) largest_number = amount
          }else{
            point_data.push(0)
          }
        }else{
          if(events[i]['type'] == 'deposit'){
            var amount = bigInt(point_data[point_data.length-1]).add(bigInt(events[i]['event'].returnValues.p6))
            point_data.push(amount)
            if(largest_number.lesser(amount)) largest_number = amount
          }else{
            var amount = bigInt(point_data[point_data.length-1]).minus(bigInt(events[i]['event'].returnValues.p5))
            point_data.push(amount)
            if(largest_number.lesser(amount)) largest_number = amount
          }
        }
        data_time_mapping[point_data.length-1] = events[i]['timestamp']

        if(i==events.length-1){
          var diff = Date.now()/1000 - events[i]['timestamp']
          var t_diff = parseInt(events[i]['timestamp'])+0;
          for(var t=0; t<diff; t+=(60*60)){
            point_data.push(point_data[point_data.length-1])
            t_diff+=(60*60)
            data_time_mapping[point_data.length-1] = t_diff
          }
        }
        else{
          var diff = events[i+1]['timestamp'] - events[i]['timestamp']
          var t_diff = parseInt(events[i]['timestamp'])+0;
          for(var t=0; t<diff; t+=(60*60)){
            point_data.push(point_data[point_data.length-1])
            t_diff+=(60*60)
            data_time_mapping[point_data.length-1] = t_diff
          }
        }
      }
  }catch(e){
    log_error(e)
  }


  const slice_pos = Math.floor(point_data.length * 0.25)
  point_data = point_data.slice(slice_pos)
  const chart_starting_time = data_time_mapping[slice_pos] * 1000

  

  var xVal = 1, yVal = 0;
  var dps = [];
  var noOfDps = 100;
  var factor = Math.round(point_data.length/noOfDps) +1;
  var recorded = false;
  for(var i = 0; i < noOfDps; i++) {
      if(largest_number == 0) yVal = 0
      else if(point_data.length == 0) yVal = 0
      else yVal = parseInt(bigInt(point_data[factor * xVal]).multiply(100).divide(largest_number))
      if(yVal != null && point_data[factor * xVal] != null){
          if(i== 23 || i == 72){
              recorded = true
              var label = ""+format_account_balance_figure(point_data[factor * xVal])
              dps.push({x: xVal,y: yVal, indexLabel: label});
          }else{
              dps.push({x: xVal, y: yVal});
          }
          xVal++;
      }
  }

  const scale = bigInt(largest_number).divide(100) == 0 ? 1 : bigInt(largest_number).divide(100)
  return { dps, chart_starting_time, scale }
}

function load_traffic_proportion_data(e5_chart_data, all_data, e5){
  var return_data = {}
  if(e5_chart_data != null){
    var e5s_events = e5_chart_data.length
    var x = ((e5s_events * 100) / all_data.length)
    var rounded_proportion = Math.round(x * 1000) / 1000
    return_data = {'e5':e5, 'percentage':rounded_proportion}
  }
  else{
    return_data = {'e5':e5, 'percentage':0}
  }

  return return_data
}

function filter_transfer_events_for_end_and_spend_transactions2(events){
  var spend_events = []
  const time_limit = (Date.now()/1000) - (60*60*24*7*53)
  const income_stream_data = {}
  const income_stream_records = {}
  var total_volume = bigInt(0)
  events.forEach(event => {
      if(event.returnValues.p1 == 5 && parseInt(event.returnValues.p5/* timestamp */) > time_limit){
          if(income_stream_records[event.returnValues.p2/* sender */] == null){
              income_stream_records[event.returnValues.p2/* sender */] = {}
          }
          if(income_stream_records[event.returnValues.p2/* sender */][event.returnValues.p3/* receiver */] == null){
              income_stream_records[event.returnValues.p2/* sender */][event.returnValues.p3/* receiver */] = []
          }
          const receivers_time_array = income_stream_records[event.returnValues.p2/* sender */][event.returnValues.p3/* receiver */]
          if(receivers_time_array.length == 0 || parseInt(event.returnValues.p5/* timestamp */) - parseInt(receivers_time_array[receivers_time_array.length-1]) > (60*60*2.3)){
              spend_events.push(event)
              if(income_stream_data[event.returnValues.p3/* receiver */] == null){
                  income_stream_data[event.returnValues.p3/* receiver */] = bigInt(0) 
              }
              income_stream_data[event.returnValues.p3/* receiver */] = bigInt(income_stream_data[event.returnValues.p3/* receiver */]).plus(event.returnValues.p4/* amount */)
              total_volume = bigInt(total_volume).plus(event.returnValues.p4/* amount */)

              income_stream_records[event.returnValues.p2/* sender */][event.returnValues.p3/* receiver */].push(event.returnValues.p5/* timestamp */)
          } 
      }
  });

  if(spend_events.length == 0){
    return 0
  }

  const filtered_income_stream_data = getBottomPercentAccounts(income_stream_data)
  const bottom_volume = Object.values(filtered_income_stream_data).reduce((total, value) => bigInt(total).plus(bigInt(value)), bigInt(0));
  
  const proportion = bigInt(bottom_volume).multiply(bigInt(100)).divide(bigInt(total_volume))
  const decimals = bigInt(bottom_volume).multiply(bigInt(100)).mod(bigInt(total_volume))

  const percentage_string = proportion.toString().toLocaleString('fullwide', {useGrouping:false})+'.'+decimals.toString().toLocaleString('fullwide', {useGrouping:false})

  return parseFloat(percentage_string).toFixed(2)
}

function getBottomPercentAccounts(obj) {
  const percent = 0.8
  const entries = Object.entries(obj);
  
  entries.sort((a, b) => a[1] - b[1]);
  const count = Math.floor(entries.length * percent);
  const bottomEntries = entries.slice(0, count);
  
  return Object.fromEntries(bottomEntries);
}

function filter_and_sort_channeling_events(events, e5){
  const local_events = []
  const language_events = []
  const international_events = []

  const language_hash = hash_my_data('language')
  const international_hash = hash_my_data('international')
  const international_hash2 = hash_my_data('en')

  events.forEach(event => {
      var index_string = event.returnValues.p1/* tag */
      if(index_string == international_hash || index_string == international_hash2){
          international_events.push(event)
      }
      else if(index_string == language_hash){
          language_events.push(event)
      }
      else{
          local_events.push(event)
      }
  });

  return { local_events: local_events.length, language_events: language_events.length, international_events: international_events.length }
}

function filter_transfer_events_for_end_and_spend_transactions(events){
  var end_events = []
  var spend_events = []

  events.forEach(event => {
      if(event.returnValues.p1 == 3){
          end_events.push(event)
      }
      else if(event.returnValues.p1 == 5){
          spend_events.push(event)
      }
  });

  return {end_events, spend_events}
}

function round_off(number){
  return (Math.round(number * 100) / 100)
}






function filter_proportion_ratio_events(events, selected_item){
  var filter_value = 60*60
  if(selected_item == '1h'){
      filter_value = 60*60
  }
  else if(selected_item == '24h'){
      filter_value = 60*60*24
  }
  else if(selected_item == '7d'){
      filter_value = 60*60*24*7
  }
  else if(selected_item == '30d'){
      filter_value = 60*60*24*30
  }
  else if(selected_item == '6mo'){
      filter_value = 60*60*24*30*6
  }
  else if(selected_item == 'all_time'){
      filter_value = 10**10
  }
  var data = []
  var cutoff_time = Date.now()/1000 - filter_value
  events.forEach(event => {
    if(event.returnValues.p8 > cutoff_time){
      data.push(event)
    }
  });

  return data
}

function get_gas_history_data_points(event_data, selected_item){
  var events = filter_proportion_ratio_events(event_data, selected_item)
  var data = []
  for(var i=0; i<events.length; i++){
      var point = parseInt(events[i].returnValues.p7)/1_000_000_000
      if(point > 0) data.push(point)
  }

  data = data.reverse();

  var xVal = 1, yVal = 0;
  var dps = [];
  var recorded = false
  for(var i = 0; i < data.length; i++) {
      yVal = data[i]
      if(yVal != null){
          if(i%(20) == 0 && i != 0 && !recorded){
              dps.push({x: xVal,y: yVal, indexLabel: yVal+" gwei"});//
              recorded = true
          }else{
              dps.push({x: xVal, y: yVal});//
          }
          xVal++;
      }
  }

  const chart_starting_time = events.length == 0 ? null : parseInt(events[0].returnValues.p8)*1000

  return { dps, starting_time: chart_starting_time }
}

async function filter_and_get_contract_data_points(e5, contract_id){
  const contract_event_ids = {
    E5 : ['e1','e2', 'e3', 'e4', 'e5', 'e6', 'e7'],
    E52 : ['e1','e2', 'e3', 'e4', 'e5'],
    F5 : ['e1','e2', 'e5', 'e4'],
    G5 : ['e1','e2'],
    G52 : ['e1','e2', 'e3', 'archive'],
    H5 : ['e1','e2','e3'],
    H52 : ['e1','e2', 'e3', 'e5', 'power'],
  }

  const contract_event_id_time_ids = {
    E5 : {'e1':'p4','e2':'p6', 'e3':'p3', 'e4':'p8', 'e5':'p4', 'e6':'p5', 'e7':'p3'},
    E52 : {'e1':'p7','e2':'p6', 'e3':'p4', 'e4':'p6', 'e5':'p5'},
    F5 : {'e1':'p5','e2':'p5', 'e5':'p6', 'e4':'p5'},
    G5 : {'e1':'p5','e2':'p6'},
    G52 : {'e1':'p5','e2':'p7', 'e3':'p3', 'archive':'p3'},
    H5 : {'e1':'p9','e2':'p5','e3':'p6'},
    H52 : {'e1':'p5','e2':'p4', 'e3':'p7', 'e5':'p5', 'power':'p7'},
  }

  const contracts_event_ids = contract_event_ids[contract_id]
  const all_events = []
  const return_data_object = {}
  const filter_period = (1000*60*60*24*7*72)
  for(var i=0; i<contracts_event_ids.length; i++){
    const focused_event_name = contracts_event_ids[i]
    const loaded_events = await filter_events(e5, contract_id, focused_event_name, {}, {})
    const time_p = contract_event_id_time_ids[contract_id][focused_event_name]
    loaded_events.forEach(event_item => {
      const event_time = parseInt(event_item.returnValues[time_p])
      all_events.push(event_time)
      if(event_time > filter_period/1000){
        const pos = (Math.floor(event_time/(60*60*3)))*(60*60*3)
        if(return_data_object[pos] == null){
          return_data_object[pos] = []
        }
        return_data_object[pos].push({})
      }
    });
  }

  all_events.sort((a, b) => a - b);

  const contract_steaming_stats_data_points = get_steaming_stats_data_points(return_data_object, {'transactions':'transactions'});

  const contract_transaction_count_data_points = get_contract_transaction_count_data_points(all_events);

  return { average: contract_steaming_stats_data_points, total: contract_transaction_count_data_points, event_count: all_events.length }
}

function get_contract_transaction_count_data_points(events){
  var point_data = []
  var data_time_mapping = {}
  try{
    for(var i=0; i<events.length; i++){
      if(i==0){
        point_data.push(1)
      }
      else{
        point_data.push(parseInt(point_data[point_data.length-1]) + (1))
      }
      data_time_mapping[point_data.length-1] = events[i]

      if(i==events.length-1){
        var diff = Date.now()/1000 - parseInt(events[i])
        var t_diff = parseInt(events[i])+0;
        for(var t=0; t<diff; t+=(60*30)){
          point_data.push(point_data[point_data.length-1]) 
          t_diff+=(60*30)
          data_time_mapping[point_data.length-1] = t_diff     
        }
      }
      else{
        var diff = parseInt(events[i+1]) - parseInt(events[i])
        var t_diff = parseInt(events[i])+0;
        for(var t=0; t<diff; t+=(60*30)){
          point_data.push(point_data[point_data.length-1])  
          t_diff+=(60*30)
          data_time_mapping[point_data.length-1] = t_diff  
        }
      }
    }
  }catch(e){
    log_error(e)
  }


  const slice_pos = Math.floor(point_data.length * 0.25)
  point_data = point_data.slice(slice_pos)
  const chart_starting_time = data_time_mapping[slice_pos] * 1000

  

  var xVal = 1, yVal = 0;
  var dps = [];
  var noOfDps = 100;
  var factor = Math.round(point_data.length/noOfDps) +1;
  // var noOfDps = data.length
  for(var i = 0; i < noOfDps; i++) {
      yVal = point_data.length > 0 ? point_data[factor * xVal] : 0
      // yVal = data[i]
      if(yVal != null){
          if(i%(Math.round(noOfDps/3)) == 0 && i != 0){
            dps.push({x: xVal,y: yVal, indexLabel: ""+format_account_balance_figure(yVal)});//
          }else{
            dps.push({x: xVal, y: yVal});//
          }
          xVal++;
      }
      
  }


  return { dps, chart_starting_time }
}






async function get_id_objects_and_hash_data(ids, item_type, known_hashes, indexing_hash, max_post_bulk_load_count){
  const object_e5_id_data = {}
  ids.forEach(id => {
    const id_object = id.split(':')
    if(object_e5_id_data[id_object[0]] == null){
      object_e5_id_data[id_object[0]] = []
    }
    object_e5_id_data[id_object[0]].push(id_object[1])
  });
  const targeted_e5s = Object.keys(object_e5_id_data)
  const created_object_events_mapping = {}
  for(var e=0; e<targeted_e5s.length; e++){
    const e5 = targeted_e5s[e]
    const targeted_ids = object_e5_id_data[e5]
    var created_object_events = [];

    if(
      item_type == 31/* token_exchange */ || 
      item_type == 33/* subscription_object */ || 
      item_type == 30/* contract_obj_id */|| 
      item_type == 25/* 25(storefront_bag_object) */||
      item_type == 32/* 32(consensus_request) */
    ){
      created_object_events = await filter_events(e5, 'E5', 'e1', {p2/* object_type */:item_type}, {})
      created_object_events = created_object_events.filter(function (event) {
        return (targeted_ids.includes(event.returnValues.p1))
      })
    }
    else if(item_type == 21/* 21(nitro_object) */){
      created_object_events = await filter_events(e5, 'E52', 'e2', {p3/* item_type */: item_type}, {})
      created_object_events = created_object_events.filter(function (event) {
        return (targeted_ids.includes(event.returnValues.p2))
      })
    }
    else if(
      item_type == 17/* 17(job_object) */ ||
      item_type == 18/* 18(post object) */ ||
      item_type == 36/* 36(type_channel_target) */ ||
      item_type == 27/* 27(storefront-item) */ ||
      item_type == 26/* 26(contractor_object) */ ||
      item_type == 19/* 19(audio_object) */ ||
      item_type == 20/* 20(video_object) */ ||
      item_type == 28/* 28(poll-object) */
    ){
      created_object_events = await filter_events(e5, 'E52', 'e2', {p3/* item_type */: item_type, p1: indexing_hash}, {})
      created_object_events = created_object_events.filter(function (event) {
        return (targeted_ids.includes(event.returnValues.p2))
      })
    }
    created_object_events_mapping[e5] = created_object_events.reverse()
  }

  const return_data = await get_objects_metadata(created_object_events_mapping, item_type, max_post_bulk_load_count, known_hashes, targeted_e5s)
  
  return { return_data, created_object_events_mapping } 
}

async function fetch_object_author_alias_event_data(created_object_events, p, max_post_bulk_load_count, e5){
  const object_author_ids = get_ids_from_events(created_object_events, p).slice(0, max_post_bulk_load_count)
  return await filter_events(e5, 'E52', 'e4', {p1/* target_id */: 11, p2/* sender_acc_id */: process_array_for_indexer_query(object_author_ids)}, {})
}

function process_array_for_indexer_query(arr){
  return '$$:'+arr.join("|");
}










function handle_node_connection_to_new_node(nodeUrl, nodeSocket){
  console.log('Connected to', nodeUrl)
  node_connection_map[nodeUrl] = nodeSocket
}

function handle_node_disconnection_from_node(nodeUrl){
  console.log('Disconnected from ', nodeUrl)
  delete node_connection_map[nodeUrl];
}

//---------------------------------------RECORD SOCKET DATA-----------------------------------------
async function record_socket_data_for_target(target, message, object_hash){
  const start_today = (Math.floor(Date.now() / (10*60*1000))) * (10*60*1000)
  if(message['verify_signature'] != null){
    const signature_confirmation = await confirm_signature(message.verify_signature, message.data, message.author_address)
    if(signature_confirmation == false) return;
  }

  const is_signature_valid = await is_message_app_signature_valid(message);
  if(!is_signature_valid) return;

  if(!is_message_time_valid(message)) return;

  if(message['record_view'] == true){
    record_trend(message['record_type'], message['record_id'], 'en', '0x', 1, {})
    // return;
  }
  if(message['no_record'] == true){
    return;
  }


  if(socket_data[start_today] == null){
    socket_data[start_today] = {}
  }
  if(socket_data[start_today][target] == null){
    socket_data[start_today][target] = {}
  }
  if(socket_data[start_today][target][object_hash] == null){
    socket_data[start_today][target][object_hash] = message
  }

  console.log(`recorded message ${message.type}`)
  // else{
  //   if(socket_data[start_today][target][object_hash]['mutable'] == true){
  //     if(await is_mutable_signature_valid(socket_data[start_today][target][object_hash], message, target) == true){
  //       socket_data[start_today][target][object_hash] = message
  //     }
  //   }
  // }
}

// async function is_mutable_signature_valid(original_object, message, target){
//   const e5 = original_object['e5'];
//   const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
//   const signature = message['signature']
//   const signature_data = message['signature_data']
//   try{
//     if(parseInt(signature_data) < (Date.now() - (5*60*1000))){
//       return false;
//     }
//     if(original_object['signature_data'] == message['signature_data'] || original_object['signature'] == message['signature']){
//       return false;
//     }
//     const final_signature_data = hash_my_data(signature_data+target+message['data'])
//     const derived_address = await web3.eth.accounts.recover(final_signature_data, signature)
//     return derived_address == original_object['author']
//   }catch(e){
//     return false
//   }
// }

function set_up_indexer_mesh_network(){
  const otherNodes = get_all_nitro_links();

  for (const nodeUrl of otherNodes) {
    if(node_connection_map[nodeUrl] == null){
      const nodeSocket = io(nodeUrl, { 
        transports: ['websocket'], 
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1_000,
        reconnectionDelayMax: 5_000,
        randomizationFactor: 0.5,
        pingInterval: 25000,
        pingTimeout: 20_000,
      });

      nodeSocket.on('connect', () => handle_node_connection_to_new_node(nodeUrl, nodeSocket));
      nodeSocket.on('disconnect', () => handle_node_disconnection_from_node(nodeUrl));
      nodeSocket.on('forward_send_message', handle_user_send_message);
      nodeSocket.on('forward_joined_room', handle_user_joined_room_message);
      nodeSocket.on('forward_signal', handle_signal_message);
      nodeSocket.on('forward_room_message', handle_room_message);
      nodeSocket.on('forward_user_left', handle_user_left_message);
      nodeSocket.on('forward_joined_chatroom', handle_user_joined_chatroom_message);
      nodeSocket.on('forward_chatroom_message', handle_chatroom_message);
    }
  }
}

function get_all_nitro_links(){
  const nodes = []
  Object.keys(data['nitro_link_data']).forEach(e5 => {
    Object.values(data['nitro_link_data'][e5]).forEach(link => {
      if(!nodes.includes(link) && link != ENDPOINT_URL) nodes.push(link);
    });
  });
  return nodes
}

function get_object_size_in_kbs(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)).length;
  return (bytes / (1024)).toFixed(2); // Convert bytes to KB
}




function does_forward_origin_exist(forward_origin){
  const otherNodes = get_all_nitro_links();
  return otherNodes.includes(forward_origin)
}

function logg(message){
  log_error({stack: message})
}

async function handle_user_send_message({ to, message, forward_id, target, object_hash, secondary_target, forward_origin }) {
  // logg('incoming message from '+forward_origin)
  if(does_forward_id_exist(forward_id) || get_object_size_in_kbs(message) > 24 || 
  !is_message_valid_if_pre_purchase(message) || 
  !does_forward_origin_exist(forward_origin) || !is_message_time_valid(message)){
    return;
  }

  const is_signature_valid = await is_message_app_signature_valid(message)
  if(!is_signature_valid) return

  const userId_target = connected_users.get(to);
  if (userId_target) {
    userId_target.emit('send_message', { from: message.author_address, message, remote: true, target, object_hash });
    if(connected_users_sub_sockets[userId_target.userId] != null){
      const socket_id_keys = Object.keys(connected_users_sub_sockets[userId_target.userId])
      socket_id_keys.forEach(socket_id => {
        if(userId_target.id != socket_id){
          connected_users_sub_sockets[userId_target.userId][socket_id].emit('send_message', { from: message.author_address, message, remote: true, target, object_hash });
        }
      });
    }
  }
  else {
    // forward to other nodes to ensure full propagation if enabled
    Object.entries(node_connection_map).forEach(([url, n]) => {
      if(url != forward_origin) n.emit('forward_send_message', { to, message, forward_id, target, object_hash, secondary_target, forward_origin })
    });

    if(registered_notification_subscriptions[to] != null){
      const subscription = registered_notification_subscriptions[to];
      try{
        webpush.sendNotification(subscription, JSON.stringify(message));
      }catch(e){
        log_error(e)
      }
    }
  }

  record_socket_data_for_target(target, message, object_hash);
  record_socket_data_for_target(secondary_target, message, object_hash);
}

function handle_user_joined_room_message({roomId, userId, forward_id, forward_origin}){
  if(does_forward_id_exist(forward_id) || !does_forward_origin_exist(forward_origin)) return;
  if (!rooms[roomId]) {
    rooms[roomId] = [];
  }
  const usersInRoom = rooms[roomId];
  const userId_target = connected_users.get(userId);

  if(usersInRoom.length > 0){
    const existing_userId_target = connected_users.get(usersInRoom[0]);
    if(existing_userId_target){
      existing_userId_target.to(roomId).emit("user_joined", {userId, roomId});
    }
  }
  
  usersInRoom.forEach(existing_user => {
    if(userId_target){
      userId_target.emit("user_in_room", {userId: existing_user, roomId});
    }
  });

  rooms[roomId].push(userId);

  Object.entries(node_connection_map).forEach(([url, n]) => {
    if(url != forward_origin) n.emit('forward_joined_room', { roomId, userId, forward_id, forward_origin })
  });
}

function handle_signal_message({from, to, data, isInitiator, forward_id, forward_origin}){
  if(does_forward_id_exist(forward_id) || !does_forward_origin_exist(forward_origin)) return;
  const signalType = data.type || 'unknown';
  const target = connected_users.get(to);
  if(target){
    if (isInitiator && signalType === 'offer') {
      // This is an offer, send it as offer-received
      if(target) target.emit("offer_received", { from, signal: data });
    } else {
      // This is an answer or other signal, relay normally
      if(target) target.emit("signal", { from, data });
    }
  }

  Object.entries(node_connection_map).forEach(([url, n]) => {
    if(url != forward_origin) n.emit('forward_signal', { from, to, data, isInitiator, forward_id, forward_origin })
  });
}

async function handle_room_message({userId, roomId, message, forward_id, target, object_hash, forward_origin}){
  if(does_forward_id_exist(forward_id) || !is_message_valid_if_pre_purchase(message) || 
  !does_forward_origin_exist(forward_origin) || get_object_size_in_kbs(message) > 24 || !is_message_time_valid(message)) return;

  const is_signature_valid = await is_message_app_signature_valid(message)
  if(!is_signature_valid) return;

  const usersInRoom = rooms[roomId];
  if(usersInRoom.length > 0){
    const existing_userId_target = connected_users.get(usersInRoom[0]);
    if(existing_userId_target){
      existing_userId_target.to(roomId).emit("room_message", {userId, message, roomId, target, object_hash});
      record_socket_data_for_target(target, message, object_hash);
    }
  }
  Object.entries(node_connection_map).forEach(([url, n]) => {
    if(url != forward_origin) n.emit('forward_room_message', { userId, roomId, message, forward_id, target, object_hash, forward_origin })
  });
}

function handle_user_left_message({userId, roomId, forward_id, forward_origin}){
  if(does_forward_id_exist(forward_id) || !does_forward_origin_exist(forward_origin)) return;
  if(rooms[roomId] != null){
    const index = rooms[roomId].indexOf(userId);
    if (index !== -1) {
      rooms[roomId].splice(index, 1);
      const usersInRoom = rooms[roomId];
      if(usersInRoom.length > 0){
        const existing_userId_target = connected_users.get(usersInRoom[0]);
        if(existing_userId_target){
          existing_userId_target.to(roomId).emit("user_left", {userId, roomId});
        }
      }
    }
    
    if (rooms[roomId].length === 0) {
      delete rooms[roomId];
    }
  }

  Object.entries(node_connection_map).forEach(([url, n]) => {
    if(url != forward_origin) n.emit('forward_user_left', { userId, roomId, forward_id, forward_origin })
  });
}

function handle_user_joined_chatroom_message({roomId, userId, forward_id, forward_origin}){
  if(does_forward_id_exist(forward_id) || !does_forward_origin_exist(forward_origin)) return;
  if (!rooms[roomId]) {
    rooms[roomId] = [];
  }
  const usersInRoom = rooms[roomId];
  if(usersInRoom.length > 0){
    const existing_userId_target = connected_users.get(usersInRoom[0]);
    if(existing_userId_target){
      existing_userId_target.to(roomId).emit("user_joined_chatroom", {userId, roomId});
    }
  }

  const userId_target = connected_users.get(userId);
  usersInRoom.forEach(existing_user => {
    if(userId_target){
      userId_target.emit("user_in_chatroom", {userId: existing_user, roomId});
      if(connected_users_sub_sockets[userId_target.userId] != null){
        const socket_id_keys = Object.keys(connected_users_sub_sockets[userId_target.userId])
        socket_id_keys.forEach(socket_id => {
          if(userId_target.id != socket_id){
            connected_users_sub_sockets[userId_target.userId][socket_id].emit("user_in_chatroom", {userId: existing_user, roomId});
          }
        });
      }
    }
  });

  rooms[roomId].push(userId);

  Object.entries(node_connection_map).forEach(([url, n]) => {
    if(url != forward_origin) n.emit('forward_joined_chatroom', { roomId, userId, forward_id, forward_origin })
  });
}

async function handle_chatroom_message({userId, roomId, message, forward_id, target, object_hash, forward_origin}){
  if(does_forward_id_exist(forward_id) || !is_message_valid_if_pre_purchase(message) || 
  !does_forward_origin_exist(forward_origin) || get_object_size_in_kbs(message) > 24 || !is_message_time_valid(message)) return;
  
  const is_signature_valid = await is_message_app_signature_valid(message)
  if(!is_signature_valid) return

  const usersInRoom = rooms[roomId];
  if(usersInRoom.length > 0){
    const existing_userId_target = connected_users.get(usersInRoom[0]);
    if(existing_userId_target){
      existing_userId_target.to(roomId).emit("chatroom_message", {userId, message, roomId, target, object_hash});
      record_socket_data_for_target(target, message, object_hash);
    }
  }
  Object.entries(node_connection_map).forEach(([url, n]) => {
    if(url != forward_origin) n.emit('forward_chatroom_message', { userId, roomId, message, forward_id, target, object_hash, forward_origin })
  });
}

async function is_message_app_signature_valid(message){
  if(message['type'] != 'open_signature_request' && message['type'] != 'pre_purchase_transaction'){
    if(message['app_signature'] == null) return false;
    return await confirm_signature(message.app_signature, message.data, privacy_address)
  }else{
    return true
  }
}







async function stash_old_socket_data_in_cold_storage(){
  const keys = Object.keys(socket_data)
  const now = Date.now()
  if(keys.length > 0){
    const records_file = await read_file('cold_storage_records_file', 'cold_storage_records_folder')
    const tag_records_file = await read_file('cold_storage_tag_records_file', 'cold_storage_tag_records_folder')
    const record_obj = {}
    const cutoff_timestamp = Date.now() - (10*60*1000)
    keys.forEach(timestamp => {
      if(parseInt(timestamp) < cutoff_timestamp){
        record_obj[timestamp] = structuredClone(socket_data[timestamp])
        Object.keys(socket_data[timestamp]).forEach(target_record => {
          if(records_file[now] == null){
            records_file[now] = []
          }
          records_file[now].push(target_record)
          Object.keys(socket_data[timestamp][target_record]).forEach(object_hash => {
            if(socket_data[timestamp][target_record][object_hash]['tags'] != null && 
              Array.isArray(socket_data[timestamp][target_record][object_hash]['tags'])
            ){
              socket_data[timestamp][target_record][object_hash]['tags'].forEach(recorded_tag => {
                if(tag_records_file[recorded_tag] == null){
                  tag_records_file[recorded_tag] = []
                }
                tag_records_file[recorded_tag].push(now)
              });
            }
          });
        });
        delete socket_data[timestamp]
      }
    });

    if(Object.keys(record_obj).length > 0){
      write_stat_to_cold_storage(record_obj, 'socket_data_history', 'cold_storage_socket_data_records', true, now)
    }

    await rewrite_file('cold_storage_records_file', 'cold_storage_records_folder', records_file)
    await rewrite_file('cold_storage_tag_records_file', 'cold_storage_tag_records_folder', tag_records_file)
  }
}

async function rewrite_file(records_file, directory, storage_object){
  const write_data = JSON.stringify(storage_object, (_, v) => typeof v === 'bigint' ? v.toString() : v)
  var dir = `./${directory}`
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir);
  }
  const file_path = `${directory}/${records_file}.json`
  fs.writeFile(file_path, write_data, (error) => {
    if (error) {
      log_error(error)
    }
  });
  cache_read_file(storage_object, file_path)
}

async function get_socket_data(targets, filter_end_time, filter_tags, filter_authors, filter_recipients, all_tags_present, target_channeling, target_e5, target_lan, target_state, size_limit_in_kbs, filter_start_time, filter_type=''){
  const return_data = {}
  const time_keys = Object.keys(socket_data)
  const filter_object_function = (target_object) => {
    var filter_object_return_obj = structuredClone(target_object)
    if(target_channeling != ''){
      console.log('filtering by channel...')
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  value['channeling'] == target_channeling)
      );
    }
    if(target_e5 != ''){
      console.log('filtering by e5...')
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  value['e5'] == target_e5)
      );
    }
    if(target_lan != ''){
      console.log('filtering by language...')
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  value['lan'] == target_lan)
      );
    }
    if(target_state != ''){
      console.log('filtering by state...')
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  value['state'] == target_state)
      );
    }
    if(filter_type != ''){
      console.log('filtering by type...')
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  value['type'] == filter_type)
      );
    }
    if(filter_authors.length > 0){
      console.log('filtering by filter_authors...')
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  filter_authors.includes(value['author']))
      );
    }
    if(filter_recipients.length > 0){
      console.log('filtering by filter_recipients...')
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  filter_recipients.includes(value['recipient']))
      );
    }
    if(filter_tags.length > 0){
      console.log('filtering by filter tags...')
      const filter_fun = (target_array, filter_tags) => {
        // const setA = new Set(target_array);
        return filter_tags.some(el => target_array.includes(el));
      }
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  filter_fun(value['tags'], filter_tags))
      );
    }
    if(all_tags_present.length > 0){
      console.log('filtering by filter tags for all tags present...')
      const filter_all_fun = (target_array, filter_tags) => {
        const setA = new Set(target_array);
        return filter_tags.every(el => setA.has(el));
      }
      filter_object_return_obj = Object.fromEntries(
        Object.entries(filter_object_return_obj).filter(([key, value]) =>  filter_all_fun(value['tags'], all_tags_present))
      );
    }
    return filter_object_return_obj
  }

  time_keys.forEach(socket_data_time_key => {
    if(parseInt(socket_data_time_key) >= filter_end_time && parseInt(socket_data_time_key) <= parseInt(filter_start_time)){
      return_data[socket_data_time_key] = {}
      // const active_targets = Object.keys(socket_data[socket_data_time_key]).filter((t_item) => {
      //   return targets.includes(t_item) || targets.length == 0
      // })
      // const active_targets = targets.length == 0 ? Object.keys(socket_data[socket_data_time_key]) : targets;
      const active_targets = targets;
      active_targets.forEach(target => {
        if(socket_data[socket_data_time_key][target] != null){
          return_data[socket_data_time_key][target] = filter_object_function(socket_data[socket_data_time_key][target])

          if(Object.keys(return_data[socket_data_time_key][target]).length == 0){
            delete return_data[socket_data_time_key][target]
          }
        }
      });
      if(Object.keys(return_data[socket_data_time_key]).length == 0){
        delete return_data[socket_data_time_key]
      }
    }
  });

  const records_file = await read_file('cold_storage_records_file', 'cold_storage_records_folder')
  var selected_cold_storage_request_stat_files = data['cold_storage_socket_data_records'].filter(function (time) {
    const filter_fun = (target_array, filter_tags) => {
      const setA = new Set(target_array);
      return filter_tags.some(el => setA.has(el));
    }
    return (
      parseInt(time) >= parseInt(filter_end_time) && 
      parseInt(time) <= parseInt(filter_start_time) && 
      ((records_file[time] != null && filter_fun(records_file[time], targets)) || time < 1762433953000)
    )
  }).reverse();

  if(filter_tags.length > 0 || all_tags_present.length > 0){
    const tag_records_file = await read_file('cold_storage_tag_records_file', 'cold_storage_tag_records_folder')
    var tag_record_files = []
    filter_tags.forEach(tag => {
      if(tag_records_file[tag] != null){
        tag_record_files = tag_record_files.concat(tag_records_file[tag])
      }
    });
    all_tags_present.forEach(tag => {
      if(tag_records_file[tag] != null){
        tag_record_files = tag_record_files.concat(tag_records_file[tag])
      }
    });

    const final_tag_record_files = tag_record_files.map(e => parseInt(e))
    selected_cold_storage_request_stat_files = selected_cold_storage_request_stat_files.filter(function (time) {
      return (final_tag_record_files.includes(parseInt(time)) || parseInt(time) < 1764262930000)
    })
  }

  var fetch_total = 0;
  for(var i=0; i<selected_cold_storage_request_stat_files.length; i++){
    if(get_object_size_in_kbs(return_data) > size_limit_in_kbs) continue;
    const fetch_and_filter = async () => {
      const focused_file = selected_cold_storage_request_stat_files[i]
      const object = await read_file(focused_file, 'socket_data_history')
      const time_keys = Object.keys(object)
      time_keys.forEach(socket_data_time_key => {
        if(parseInt(socket_data_time_key) > filter_end_time){
          return_data[socket_data_time_key] = {}
          // const active_targets = Object.keys(object[socket_data_time_key]).filter((t_item) => {
          //   return targets.includes(t_item) || targets.length == 0
          // })
          // const active_targets = targets.length == 0 ? Object.keys(object[socket_data_time_key]) : targets;
          const active_targets = targets;
          active_targets.forEach(target => {
            if(object[socket_data_time_key][target] != null){
              return_data[socket_data_time_key][target] = filter_object_function(object[socket_data_time_key][target])

              if(Object.keys(return_data[socket_data_time_key][target]).length == 0){
                delete return_data[socket_data_time_key][target]
              }
            }
          });
          if(Object.keys(return_data[socket_data_time_key]).length == 0){
            delete return_data[socket_data_time_key]
          }
        }
      });
      fetch_total--;
    }
    fetch_total++;
    fetch_and_filter()
  }

  while (fetch_total > 0) {
    if (fetch_total == 0) break;
    await new Promise(resolve => setTimeout(resolve, 500))
  }

  console.log('return_data after cold storage filtering', socket_data, return_data, targets)

  return return_data;
}

async function is_socket_privacy_signature_valid(privacy_signature, e5, signature, signature_data, userId){
  try{
    if(privacy_signature != null && privacy_signature != 'e' && data['e'].includes(e5)){
      const encrypted_signature_data_array = decodeURIComponent(privacy_signature).split('|')
      const registered_user = encrypted_signature_data_array[0]
      const encrypted_signature = encrypted_signature_data_array[1]
      if(userKeysMap.get(registered_user) == null || is_e5_locked(e5) || !(await is_signature_valid(signature, e5, signature_data, userId))){
        return false
      }
      else{
        const registered_users_key = userKeysMap.get(registered_user)['key']
        const decrypted_signature = await decrypt_secure_data(encrypted_signature, registered_users_key)
        return await is_privacy_signature_valid(decrypted_signature)
      }
    }
    return false
  }
  catch(e){
    return false
  }
}

function is_e5_locked(e5){
  try{
    const primary_account_transaction_data = data['data_indexes'][e5]['primary_account_transaction_data'];
    const main_contract = data['data_indexes'][e5]['created_contract_data'][2];
    const primary_account_last_tx_time = primary_account_transaction_data[0][1/* last_transaction_time */]
    const time_diff = (Date.now()/1000) - parseInt(primary_account_last_tx_time)
    console.log('e5_locked?: ', time_diff > main_contract[1][40])
    return time_diff > main_contract[1][40];
  }catch(e){
    return false;
  }
}

async function is_signature_valid(signature, e5, signature_data, userId){
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  try{
    if(parseInt(signature_data) < (Date.now() - (5*60*1000))){
      return false
    }
    const original_address = await web3.eth.accounts.recover(signature_data.toString(), signature)
    const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, data[e5]['addresses'][0]);
    const accounts = await e5_contract.methods.f167([],[original_address], 2).call((error, result) => {});
    const does_account_exist = accounts[0] != 0 && accounts[0] > 1000
    const balance = await web3.eth.getBalance(original_address)
    const required_balance = bigInt(data['target_minimum_balance_amounts'][e5]) || bigInt(1)
    const does_account_have_enough_ether = !bigInt(balance).isZero() && bigInt(balance).greaterOrEquals(required_balance)
    return /* does_account_exist == true && does_account_have_enough_ether == true && */ original_address == userId;
  }catch(e){
    return false
  }
}

function does_forward_id_exist(forward_id){
  if(forward_ids[forward_id] == null){
    forward_ids[forward_id] = Date.now()
    return false
  }
  return true;
}

function delete_old_forward_data(){
  const cut_off_timestamp = Date.now() - (60*60*1000)
  Object.keys(forward_ids).forEach(forward_id => {
    if(forward_ids[forward_id] < cut_off_timestamp){
      delete forward_ids[forward_id]
    }
  });
}








async function has_user_paid_subscription_for_calls_functionality(signature, signature_data, e5){
  if(!data['e'].includes(e5)){
    return false
  }
  if(data['voice_calls_subscription_objects'][e5] == null && Object.keys(data['voice_calls_subscription_objects']).length > 0){
    return false;
  }
  else if(Object.keys(data['voice_calls_subscription_objects']).length == 0){
    return true;
  }

  const subscription_id = data['voice_calls_subscription_objects'][e5]
  const account_payment_information = await get_subscription_payment_information(e5, signature_data, subscription_id, signature)

  return account_payment_information['expiry_time'] > Date.now() / 1000
}

function is_users_transaction_valid(userId){
  if(socket_transaction_times[userId] == null){
    socket_transaction_times[userId] = Date.now()
    return true
  }else{
    const difference = Date.now() - socket_transaction_times[userId]
    if(difference < (350)){
      socket_transaction_times[userId] = Date.now()
      return false
    }else{
      socket_transaction_times[userId] = Date.now()
      return true
    }
  }
}

function delete_old_transaction_id_data(){
  const cut_off_timestamp = Date.now() - (60*60*1000)
  Object.keys(socket_transaction_times).forEach(userId => {
    if(socket_transaction_times[userId] < cut_off_timestamp){
      delete socket_transaction_times[userId]
    }
  });
}

function ensure_valid_message(message, hash){
  if(message.mutable == true) return true;
  const message_string = (JSON.stringify(message, (_, v) => typeof v === 'bigint' ? v.toString() : v));
  const message_hash = hash_my_data(message_string)
  return message_hash == hash;
}

function record_object_tags_if_any(target, message){
  if(target == 'jobs' || target == 'posts') record_trend('uploads', message['tags'], message['lan'], message['state'], message['item_type'], {});
}








async function update_coin_transaction_fees(){
  await new Promise(r => setTimeout(r, 10_000));
  const bitcoin_fees = await get_bitcoin_fees()
  const litecoin_fees = await get_litecoin_fees()
  const dogecoin_fees = await get_dogecoin_fees()
  const dash_fees = await get_dash_fees()
  const exchange_rates = await get_exchange_rates()
  // const coin_chart_info = await get_coin_ether_chart_info()
  
  data['fees_object'] = {
    'bitcoin':bitcoin_fees,
    'litecoin':litecoin_fees, 
    'dogecoin':dogecoin_fees, 
    'dash':dash_fees
  }
  if(exchange_rates != null){
    data['exchange_rates'] = exchange_rates
  }
  // data['coin_chart_info'] = coin_chart_info
}

async function update_coin_ether_chart_info(){
  await new Promise(r => setTimeout(r, 10_000));
  const coin_chart_info = await get_coin_ether_chart_info()
  if(Object.keys(coin_chart_info).length == 0) return;
  data['coin_chart_info'] = coin_chart_info
}

get_bitcoin_fees = async () => {
  var request = `https://api.blockcypher.com/v1/btc/main`
  try{
    const response = await fetch(request);
    if (!response.ok) {
      console.log(response)
      // throw new Error(`Failed to retrieve data. Status: ${response}`);
      return 14.37
    }
    var data = await response.text();
    var parsed_obj = JSON.parse(data);
    return (parsed_obj['medium_fee_per_kb'] / 1024)
  }
  catch(e){
    console.log('coin',e)
    return 14.37
  }
}

get_litecoin_fees = async () => {
  var request = `https://api.blockcypher.com/v1/ltc/main`
  try{
    const response = await fetch(request);
    if (!response.ok) {
      console.log(response)
      // throw new Error(`Failed to retrieve data. Status: ${response}`);
      return 32.5
    }
    var data = await response.text();
    var parsed_obj = JSON.parse(data);
    return parsed_obj['medium_fee_per_kb'] / 1024
  }
  catch(e){
    console.log('coin',e)
    return 32.5
  }
}

get_dogecoin_fees = async () => {
  var request = `https://api.blockcypher.com/v1/doge/main`
  try{
    const response = await fetch(request);
    if (!response.ok) {
      console.log(response)
      // throw new Error(`Failed to retrieve data. Status: ${response}`);
      return 1600000
    }
    var data = await response.text();
    var parsed_obj = JSON.parse(data);
    return parsed_obj['medium_fee_per_kb'] / 1024
  }
  catch(e){
    console.log('coin', e)
    return 1600000
  }
}

get_dash_fees = async () => {
  var request = `https://api.blockcypher.com/v1/dash/main`
  try{
    const response = await fetch(request);
    if (!response.ok) {
      console.log('coin',response)
      // throw new Error(`Failed to retrieve data. Status: ${response}`);
      return 100
    }
    var data = await response.text();
    var parsed_obj = JSON.parse(data);
    return parsed_obj['medium_fee_per_kb'] / 1024
  }
  catch(e){
    console.log('coin',e)
    return 100
  }
}

get_exchange_rates = async () => {
  const key = process.env.EXCHANGE_RATES_KEY;
  if(key == null || key == '') return;
  const request = `https://v6.exchangerate-api.com/v6/${key}/latest/USD`
  try{
    const response = await fetch(request);
    if (!response.ok) {
      console.log('coin',response)
      throw new Error(`Failed to retrieve data. Status: ${response}`);
    }
    var data = await response.text();
    var parsed_obj = JSON.parse(data);
    if(parsed_obj['result'] == 'success'){
      return parsed_obj['conversion_rates']
    }
  }
  catch(e){
    log_error(e)
  }
}

get_coin_ether_chart_info = async () => {
  const currencies = require('./coins.cjs')
  const chart_data = {}
  for(var i=0; i<currencies.length; i++){
    const currency_obj = currencies[i]
    const chart_info = await get_chart_info(currency_obj['id'])
    if(chart_info == null) continue;
    chart_data[currency_obj['symbol'].toUpperCase()] = chart_info
    await new Promise(r => setTimeout(r, 1200));
  }
  return chart_data
}

get_chart_info = async (id) => {
  const key = process.env.COINGECKO_API_KEY;
  if(key == null || key == '') return;
  const request = `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=365`
  const body = { headers: { "x-cg-demo-api-key": key } }
  try{
    const response = await fetch(request, body);
    if (!response.ok) {
      throw new Error(`${id}: ${response.status}`);
    }
    const return_data = await response.json();;
    return return_data['prices']
  }
  catch(e){
    log_error(e)
  }
}


async function update_chart_info_for_evm_traffic(){
  await new Promise(r => setTimeout(r, 10_000));
  const e5s = require('./e5s.cjs')
  const e5_ids = Object.keys(e5s)
  for(var i=0; i<e5_ids.length; i++){
    const focused_e5 = e5_ids[i];
    load_and_set_e5_ether_block_usage_info(focused_e5, e5s[focused_e5])
  }
}

async function load_and_set_e5_ether_block_usage_info(e5, object){
  const { url, block } = await check_for_available_rpc(object['web3'])

  const web3 = new Web3(url);
  const symbol = object['token']
  const current_height = data['ether_usage_chart_info']?.[symbol]?.['height']
  
  const last_blocks = [];
  const count = current_height != null && block - current_height < 10 ? block - current_height : 10

  if(count < 5 || block == 0){/* if no starting block has been specified, or not enough blocks have been mined to justify an update, return */
    return;
  }

  var start = parseInt(block)-count;
  if(block < count){/* if less than n blocks have been mined, start at 0 */
    start = 0;
  }

  var total = 0 /* total gas used in the last n blocks */
  var total_proportion = 0 /* total gas used as a proportion of the gas limit */
  var total_time = 0 /* total time, used to calculate average time */
  var total_denom = 0 /* denominator for dividing the totals. */
  var gas_limit = 0 /* the gas limit for each of the blocks mined. */
  var total_gas_price = 0

  await new Promise(r => setTimeout(r, 1000));
  for (let i = start; i <= block; i++) {
    const block_data = await web3.eth.getBlock(i)
    await new Promise(r => setTimeout(r, 1000));
    const gasPrice = await web3.eth.getGasPrice();
    
    if(block_data != null){
      const block_gas_used = parseInt(block_data.gasUsed)
      gas_limit = parseInt(block_data.gasLimit)
      const time = parseInt(block_data?.timestamp)

      total += block_gas_used
      total_proportion += ((block_gas_used * 100) / gas_limit)
      total_denom ++;
      total_time += time
      if(gasPrice != null){
        total_gas_price += parseInt(gasPrice)
      }

      if(i < block) await new Promise(r => setTimeout(r, 1000));
    }
  }

  const value = (total / total_denom)
  const proportion_value = (total_proportion / total_denom)
  const time = (total_time / total_denom)
  const gas_price = (total_gas_price / total_denom)

  if(data['ether_usage_chart_info'] == null){
    data['ether_usage_chart_info'] = {}
  }
  if(data['ether_usage_chart_info'][symbol] == null){
    data['ether_usage_chart_info'][symbol] = {
      'height': 0, 
      'data': [], 
      'final_data':[], 
      'final_data_checkpoint': Math.floor(Date.now()/(6*60*1000))
    }
  }

  data['ether_usage_chart_info'][symbol]['data'].push([time, value, proportion_value, gas_price])
  data['ether_usage_chart_info'][symbol]['height'] = block

  if(data['ether_usage_chart_info'][symbol]['final_data_checkpoint'] != Math.floor(Date.now()/(6*60*1000))){
    data['ether_usage_chart_info'][symbol]['final_data_checkpoint'] = Math.floor(Date.now()/(6*60*1000))
    const temp_obj = {}
    data['ether_usage_chart_info'][symbol]['data'].forEach(point => {
      const key = Math.floor(point[0]/(6*60))
      if(temp_obj[key] == null){
        temp_obj[key] = {'t':0, 'v':0, 'p':0, 'c':0, 'g':0}
      }
      temp_obj[key]['t'] += point[0]
      temp_obj[key]['v'] += point[1]
      temp_obj[key]['p'] += point[2]
      temp_obj[key]['g'] += point[3]
      temp_obj[key]['c'] ++;
    });

    if(data['ether_usage_chart_info'][symbol]['final_data'] == null){
      data['ether_usage_chart_info'][symbol]['final_data'] = []
    }
    
    Object.keys(temp_obj).forEach(entry => {
      const final_time = temp_obj[entry]['t'] / temp_obj[entry]['c']
      const final_value = temp_obj[entry]['v'] / temp_obj[entry]['c']
      const final_proportion = temp_obj[entry]['p'] / temp_obj[entry]['c']
      const final_gas_price = temp_obj[entry]['g'] / temp_obj[entry]['c']
      data['ether_usage_chart_info'][symbol]['final_data'].push([final_time, final_value, final_proportion, final_gas_price])
    });

    data['ether_usage_chart_info'][symbol]['data'] = []
  }
  
  data['ether_usage_chart_info'][symbol]['final_data'] = data['ether_usage_chart_info'][symbol]['final_data'].slice().filter((point) => {
    return point[0] > (Date.now()/1000)-(60*60*24*3.5)
  })
}

async function check_for_available_rpc(rpcs){
  for(var i=0; i<rpcs.length; i++){
    const web3_url = rpcs[i];
    const web3 = new Web3(web3_url);
    try{
      const blockNumber = await web3.eth.getBlockNumber()
      if(blockNumber != null && parseInt(blockNumber) > 0){
        return { url: web3_url, block: parseInt(blockNumber) }
      }
    }catch(e){
      // log_error(e)
    }
  }
  return { url: rpcs[0], block: 0 }
}










async function get_accounts_address(account_id, e5){
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  const e5_contract = new web3.eth.Contract(E5_CONTRACT_ABI, data[e5]['addresses'][0]);
  return await e5_contract.methods.f289(account_id).call((error, result) => {});
}

function isValidURL(string){
  let url;
  try {
    url = new URL(string);
  } catch (_) {
    return false;  
  }
  return url.protocol === "https:" || url.protocol === "wss:";
}

async function send_signature_request_to_target(target_account_id, target_e5, signature_data, target_webhook_url, sender_account, sender_account_e5, signature_request_id){
  const target_address = await get_accounts_address(target_account_id, target_e5)
  const sender_address = await get_accounts_address(sender_account, sender_account_e5)

  if(target_address == '0x0000000000000000000000000000000000000000' || sender_address == '0x0000000000000000000000000000000000000000'){
    return false;
  }

  const signature_request = {
    'sender_account': sender_account,
    'sender_account_e5': sender_account_e5,
    'signature_data': signature_data,
    'target_address': target_address,
    'sender_address':sender_address,
    'signature_request_id': signature_request_id,
    'target_webhook_url': target_webhook_url,
    'time': Date.now(),
  }

  const object_as_string = JSON.stringify(signature_request, (key, value) =>
    typeof value === 'bigint' ? value.toString() : value
  )

  const author = sender_account
  const e5 = sender_account_e5
  const recipient = ''
  const channeling = ''
  const lan = ''
  const state = ''

  const message = {
    type: 'open_signature_request',
    author: author,
    id: signature_request_id,
    recipient: recipient,
    tags: tags,
    channeling: channeling,
    e5: e5,
    lan: lan,
    state: state,
    data: object_as_string,
    nitro_id: '',
    time: Math.round(Date.now()/1000),
    block: sync_block_number,
  }
  const object_hash = hash_my_data(message)
  const target = 'open_signature_request|'+target_address
  const user_target = connected_users.get(target_address);

  if (user_target) {
    user_target.emit('send_message', { from: sender_address, message, target, object_hash });
    if(connected_users_sub_sockets[user_target.userId] != null){
      const socket_id_keys = Object.keys(connected_users_sub_sockets[user_target.userId])
      socket_id_keys.forEach(socket_id => {
        if(user_target.id != socket_id){
          connected_users_sub_sockets[user_target.userId][socket_id].emit('send_message', { from: sender_address, message, target, object_hash });
        }
      });
    }
  } else {
    // Forward to other nodes
    const forward_id = makeid(35)
    Object.values(node_connection_map).forEach(nodeSocket => {
      nodeSocket.emit('forward_send_message', { to, message, forward_id: forward_id, target, object_hash, forward_id, forward_origin: ENDPOINT_URL});
    });
  }
  record_socket_data_for_target(target, message, object_hash);
  return true;
}

async function is_message_valid_if_pre_purchase(message){
  if(message.type != 'pre_purchase_transaction') return true;
  if(!data['e'].includes(message.e5)) return false;

  const e5 = message.e5;
  const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
  const signature = message['signature']
  const signature_data = message['data']
  const ipfs = JSON.parse(message.data)
  try{
    const derived_address = await web3.eth.accounts.recover(signature_data, signature)
    if(derived_address != ipfs['sender_address']) return false;

    const contract_e5 = ipfs['contract_e5']
    const contract_id = ipfs['contract_id']


    const indexer_events = await filter_events(contract_e5, 'E52', 'e5', {p1/* target_id */: contract_id}, {})
    const first_event = indexer_events[0]
    const hash = get_data_id_from_ecid(first_event.returnValues.p4/* string_data */)
    const hash_data = await fetch_hashes_from_file_storage_or_memory([hash])
    const container_data = JSON.parse(hash_data[hash])
    const pre_purchase_credit_value = container_data['tags']['credits_price_data']
    const exchanges_for_pre_purchase_events = pre_purchase_credit_value.map(pe => pe['id'])


    const pre_purchase_record_events = await filter_events(contract_e5, 'E52', 'e4', {p1/* target_id */:30/* 30(contract_prepurchase_credits_sale) */, p3/* context */:contract_id, p4/* string_data */:derived_address}, {})

    const pre_purchase_transfer_events = await filter_events(contract_e5, 'H52', 'e1', {p1/* exchange */:process_array_for_indexer_query(exchanges_for_pre_purchase_events), p3/* receiver */:contract_id}, {})

    const prepurchase_awards_events = await filter_events(contract_e5, 'H52', 'e5', {p2/* awward_receiver */:contract_id, p4/* metadata */:derived_address}, {})

    const sorted_final_pre_purchase_transfer_events = get_sorted_final_pre_purchase_transfer_events(pre_purchase_credit_value, pre_purchase_transfer_events)

    const target = 'pre_purchase|'+contract_id+contract_e5
    const my_emitted_transactions = await fetch_all_socket_emissions(target, [derived_address], [])

    const all_transfers = [];
    const used_blocks = [];
    pre_purchase_record_events.forEach(event_item => {
      const block = event_item.returnValues.p7/* block_number */
      const time = event_item.returnValues.p6/* timestamp */
      const transfer_amount = event_item.returnValues.p5/* int_data */
      
      const award_events = prepurchase_awards_events.filter(item => item.returnValues.p6/* block_number */ == block && item.returnValues.p3/* awward_context */ == transfer_amount && item.returnValues.p4/* metadata */ == derived_address);

      if(award_events.length != 0){
        const award_sender = award_events[0].returnValues.p1/* awward_sender */

        const transfer_events = sorted_final_pre_purchase_transfer_events.filter(item => item.returnValues.p6/* block_number */ == block && item.returnValues.p4/* amount */ == transfer_amount && item.returnValues.p2/* sender */ == award_sender && !used_blocks.includes(block));

        if(transfer_events.length > 0){
          all_transfers.push({'action':'in', 'time':time, 'amount':parseInt(transfer_amount)})
          used_blocks.push(block)
        }
      }
    });

    my_emitted_transactions.forEach(emission => {
      const amount = JSON.parse(emission.data)['amount']
      all_transfers.push({'action':'out', 'time':emission['time'], 'amount':parseInt(amount)})
    });

    const sorted_transactions = sortByAttributeDescending(all_transfers, 'time').reverse()

    var balance = 0;
    sorted_transactions.forEach(tx => {
      if(tx['action'] == 'in'){
        balance += tx['amount']
      }else{
        balance -= tx['amount']
      }
    });

    return balance >= ipfs['amount'];
  }
  catch(e){
    return false
  }
}

async function fetch_all_socket_emissions(target, filter_tags, filter_authors){
  const target_data = await get_socket_data([target], 0, filter_tags, filter_authors, [], [], '', '', '', '', (1024*100000), Date.now())
  const return_data = []
  const entries = Object.keys(target_data)
  for(var j=0; j<entries.length; j++){
    const time_entry = entries[j]
    const target_entries = Object.keys(target_data[time_entry])
    for(var k=0; k<target_entries.length; k++){
      const target_entry = target_entries[k]
      const object_hashes = Object.keys(target_data[time_entry][target_entry])
      for(var i=0; i<object_hashes.length; i++){
        const object_hash = object_hashes[i]
        const object_data = target_data[time_entry][target_entry][object_hash]
        return_data.push(object_data)
      }
    }
  }
  return return_data
}

async function emit_prepurchase_transaction(amount, contract_id, contract_e5, note, sender_address, transaction_id, signature){
  const contract_e5_id = contract_id+contract_e5;
  const data = {
    'amount': amount,
    'contract_id':contract_id,
    'contract_e5':contract_e5,
    'note':note,
    'sender_address': sender_address,
    'transaction_id': transaction_id,
  }

  const tags = [sender_address, note]
  const block_number = sync_block_number
  const author = sender_address
  const e5 = contract_e5
  const recipient = contract['e5_id']
  const channeling = ''
  const lan = ''
  const state = ''

  const data_to_sign = JSON.stringify(data, (key, value) =>
    typeof value === 'bigint' ? value.toString() : value
  )

  const message = {
    type: 'pre_purchase_transaction',
    message_identifier: transaction_id,
    author: author,
    id:transaction_id,
    recipient: recipient,
    tags: tags,
    channeling: channeling,
    e5: e5,
    lan: lan,
    state: state,
    data: data_to_sign,
    nitro_id: '',
    time: Math.round(Date.now()/1000),
    block: parseInt(block_number),
    signature: signature
  }

  const object_hash = hash_my_data(message)
  const room_id = 'contracts';
  const target = 'pre_purchase|'+contract_e5_id;
  const user_target = connected_users.size == 0 ? null : Array.from(connected_users.values())[
    Math.floor(Math.random() * connected_users.size)
  ];
  // Forward to other nodes
  if(!is_message_valid_if_pre_purchase(message)) return false;

  if(user_target != null) user_target.to(room_id).emit("chatroom_message", {userId: user_target.userId, message, room_id, target, object_hash});

  record_socket_data_for_target(target, message, object_hash);
  record_object_tags_if_any(target, message)

  // Forward to other nodes
  const forward_id = makeid(35)
  Object.values(node_connection_map).forEach(nodeSocket => {
    nodeSocket.emit('forward_chatroom_message', { userId: user_target.userId, room_id, message, forward_id: forward_id, target, object_hash, forward_origin: ENDPOINT_URL });
  });

  return true;
}










async function update_tag_indexer_price_tracking_info(){
  var e5s = data['e']
  for(var j=0; j<e5s.length; j++){
    const e5 = e5s[j]
    const from_block = data[e5]['tag_index_block_number'] || 0

    const indexer_events = await filter_events(e5, 'E52', 'e4', {p1/* target_id */: 31/* 31(tag_indexer_transaction_record) */, p3/* context */: 35}, {'p':'p7'/* block_number */, 'value':from_block})

    console.log('indexer_events', indexer_events)

    const hashes = []
    indexer_events.forEach(event => {
      const hash = get_data_id_from_ecid(event.returnValues.p4)/* string_data */
      if(!hashes.includes(hash)){
        hashes.push(hash)
      }
    });
    const hash_data = await fetch_hashes_from_file_storage_or_memory(hashes)
    console.log('hash_data', hash_data)

    for(var e=0; e<hashes.length; e++){
      const cid = hashes[e]
      console.log('cid', cid)
      if(hash_data[cid] == null) continue;
      const container_data = JSON.parse(hash_data[cid])
      if(container_data != null){
        try{
          if(container_data['tags'] != null){
            for(const key in container_data['tags']){
              if(container_data['tags'].hasOwnProperty(key)){
                if(key != 'color'){
                  for(var i=0; i<container_data['tags'][key].length; i++){
                    const index_values = container_data['tags'][key][i]['tags']
                    const item_type = container_data['tags'][key][i]['type']
                    const item_lan = container_data['tags'][key][i]['lan']
                    const item_state = container_data['tags'][key][i]['state']
                    const time = container_data['tags'][key][i]['time']
                    const e5_id = container_data['tags'][key][i]['e5_id']
                    const e5 = container_data['tags'][key][i]['e5']
                    const amounts = container_data['tags'][key][i]['amounts']
                    const sender = container_data['tags'][key][i]['sender']
                    const identifier = container_data['tags'][key][i]['identifier']
                    const recipient_account = container_data['tags'][key][i]['recipient_account']
                    const obligations = container_data['tags'][key][i]['obligations']
                    
                    const start_today = (Math.floor(parseInt(time) / (12*60*1000))) * (12*60*1000)
                    if(tag_price_index_values[start_today] == null){
                      tag_price_index_values[start_today] = {}
                    }
                    if(tag_price_index_values[start_today][item_type] == null){
                      tag_price_index_values[start_today][item_type] = {}
                    }
                    if(tag_price_index_values[start_today][item_type][item_lan] == null){
                      tag_price_index_values[start_today][item_type][item_lan] = {}
                    }
                    
                    index_values.forEach(tag => {
                      if(tag_price_index_values[start_today][item_type][item_lan][tag] == null){
                        tag_price_index_values[start_today][item_type][item_lan][tag] = {}
                      }
                      if(tag_price_index_values[start_today][item_type][item_lan][tag][item_state] == null){
                        tag_price_index_values[start_today][item_type][item_lan][tag][item_state] = {}
                      }
                      if(tag_price_index_values[start_today][item_type][item_lan][tag][item_state][e5] == null){
                        tag_price_index_values[start_today][item_type][item_lan][tag][item_state][e5] = {}
                      }
                      const other_tags = index_values.filter(function (contextual_tag) {
                        return (contextual_tag != tag)
                      });
                      
                      tag_price_index_values[start_today][item_type][item_lan][tag][item_state][e5][identifier] = {
                        'sender':sender, 'amounts':amounts, 'e5_id':e5_id, 'other_tags':other_tags, 'obligations':obligations
                      }
                    });

                    // if(recipient_account_transaction_records[recipient_account] == null){
                    //   recipient_account_transaction_records[recipient_account] = {}
                    // }
                    // if(recipient_account_transaction_records[recipient_account][start_today] == null){
                    //   recipient_account_transaction_records[recipient_account][start_today] = {}
                    // }
                    // recipient_account_transaction_records[recipient_account][start_today][identifier] = {
                    //   'tags':index_values, 'type':item_type, 'lan':item_lan, 'state':item_state, 'time':time,
                    //   'object':e5_id, 'e5':e5, 'amounts':amounts, 'sender':sender, 'obligations':obligations
                    // }
                  }
                }
              }
            }
          }
        }
        catch(e){
          log_error(e)
        }
      }else{
        console.log('container_data is null.')
      }
    }

    data[e5]['tag_index_block_number'] = data[e5]['current_block']['E52'+'e4']
  }
}

function stash_old_tag_price_data_in_cold_storage(){
  const keys = Object.keys(tag_price_index_values)
  if(keys.length > 0){
    const record_obj = {}
    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    now.setHours(0, 0, 0, 0);
    const cutoff_timestamp = now.getTime();
    keys.forEach(timestamp => {
      if(parseInt(timestamp) < cutoff_timestamp){
        record_obj[timestamp] = structuredClone(tag_price_index_values[timestamp])
        delete tag_price_index_values[timestamp]
      }
    });

    if(Object.keys(record_obj).length > 0){
      const recording_tags = []
      Object.keys(record_obj).forEach(timestamp => {
        Object.keys(record_obj[timestamp]).forEach(item_type => {
          Object.keys(record_obj[timestamp][item_type]).forEach(item_lan => {
            Object.keys(record_obj[timestamp][item_type][item_lan]).forEach(tag => {
              if(!recording_tags.includes(tag)) recording_tags.push(tag);
            });
          });
        });
      });

      const file_name = Date.now()
      add_tags_entries_to_file(recording_tags, file_name, 'cold_storage_tag_price_records')

      write_stat_to_cold_storage(record_obj, 'tag_price_stats_history', 'cold_storage_tag_price_records', true, file_name)
    }
  }
}

// function stash_old_user_obligations_data_in_cold_storage(){
//   const keys = Object.keys(recipient_account_transaction_records)
//   if(keys.length > 0){
//     const record_obj = {}
//     const now = new Date();
//     now.setMonth(now.getMonth() - 1);
//     now.setHours(0, 0, 0, 0);
//     const cutoff_timestamp = now.getTime();
//     keys.forEach(timestamp => {
//       if(parseInt(timestamp) < cutoff_timestamp){
//         record_obj[timestamp] = structuredClone(recipient_account_transaction_records[timestamp])
//         delete recipient_account_transaction_records[timestamp]
//       }
//     });

//     if(Object.keys(record_obj).length > 0){
//       write_stat_to_cold_storage(record_obj, 'user_obligations_stats_history', 'cold_storage_obligations_records', true)
//     }
//   }
// }

async function get_old_tag_price_history_data(start_time, end_time, keywords, filter_type, filter_languages, filter_states, filter_e5s){
  const all_selected_cold_storage_request_trends_files = data['cold_storage_tag_price_records'].filter(function (time) {
    return (parseInt(time) >= parseInt(start_time) && parseInt(time) <= parseInt(end_time))
  });

  const selected_cold_storage_request_trends_files = await filter_provided_entry_files_for_tags_specified('cold_storage_tag_price_records', all_selected_cold_storage_request_trends_files, keywords)

  console.log('get_old_tag_price_history_data', 'selected_cold_storage_request_trends_files', selected_cold_storage_request_trends_files, tag_price_index_values)

  var selected_cold_storage_request_trend_obj = {}
  const keys = Object.keys(tag_price_index_values)
  if(keys.length > 0){
    keys.forEach(timestamp => {
      if(parseInt(timestamp) >= parseInt(start_time) && parseInt(timestamp) <= parseInt(end_time)){
        selected_cold_storage_request_trend_obj[timestamp] = structuredClone(tag_price_index_values[timestamp])
      }
    });
  }

  const filter_function = (selected_object) => {
    const timestamp_ids = Object.keys(selected_object)
    timestamp_ids.forEach(timestamp_id => {
      const types = Object.keys(selected_object[timestamp_id])
      types.forEach(type => {
        const languages = Object.keys(selected_object[timestamp_id][type])
        languages.forEach(language => {
          const original = selected_object[timestamp_id][type][language]
          const filtered = keywords.length > 0 ? Object.fromEntries(
            Object.entries(original).filter(([key, _]) =>
              keywords.includes(key)
            )
          ) : structuredClone(original);

          if(filter_states.length > 0){
            Object.keys(filtered).forEach(tag => {
              const filtered_by_states = Object.fromEntries(
                Object.entries(filtered[tag]).filter(([key, _]) =>
                  filter_states.includes(key)
                )
              )
              filtered[tag] = filtered_by_states;
            });
          }
          if(filter_e5s.length > 0){
            Object.keys(filtered).forEach(tag => {
              Object.keys(filtered[tag]).forEach(state => {
                  const filtered_by_e5 = Object.fromEntries(
                    Object.entries(filtered[tag][state]).filter(([key, _]) =>
                      filter_e5s.includes(key)
                    )
                );
                filtered[tag][state] = filtered_by_e5;
              });
            });
          }
          
          selected_object[timestamp_id][type][language] = filtered
          if(filter_languages.length > 0 && !filter_languages.includes(language)){
            delete selected_object[timestamp_id][type][language]
          }
        });
        if(filter_type != '' && type != filter_type){
          delete selected_object[timestamp_id][type]
        }
      });
    });
    return selected_object
  }

  selected_cold_storage_request_trend_obj = filter_function(selected_cold_storage_request_trend_obj)

  let count = 0
  for(var i=0; i<selected_cold_storage_request_trends_files.length; i++){
    const focused_file = selected_cold_storage_request_trends_files[i]
    const write = async () => {
      const object = await read_file(focused_file, 'tag_price_stats_history')
      Object.assign(selected_cold_storage_request_trend_obj, filter_function(object));
      count++
    }
    write();
  }

  await new Promise(resolve => {
    const checkReady = () => {
      if (count == selected_cold_storage_request_trends_files.length) {
        resolve();
      } else {
        setTimeout(checkReady, 100);
      }
    };
    checkReady();
  });

  console.log('get_old_tag_price_history_data', selected_cold_storage_request_trend_obj)
  return selected_cold_storage_request_trend_obj

  // const timestamp_ids = Object.keys(selected_cold_storage_request_trend_obj)
  // timestamp_ids.forEach(timestamp_id => {
  //   const types = Object.keys(selected_cold_storage_request_trend_obj[timestamp_id])
  //   types.forEach(type => {
  //     const languages = Object.keys(selected_cold_storage_request_trend_obj[timestamp_id][type])
  //     languages.forEach(language => {
  //       const original = selected_cold_storage_request_trend_obj[timestamp_id][type][language]
  //       const filtered = keywords.length > 0 ? Object.fromEntries(
  //         Object.entries(original).filter(([key, _]) =>
  //           keywords.includes(key)
  //         )
  //       ) : structuredClone(original);

  //       if(filter_states.length > 0){
  //         Object.keys(filtered).forEach(tag => {
  //           const filtered_by_states = Object.fromEntries(
  //             Object.entries(filtered[tag]).filter(([key, _]) =>
  //               filter_states.includes(key)
  //             )
  //           )
  //           filtered[tag] = filtered_by_states;
  //         });
  //       }
  //       if(filter_e5s.length > 0){
  //         Object.keys(filtered).forEach(tag => {
  //           Object.keys(filtered[tag]).forEach(state => {
  //               const filtered_by_e5 = Object.fromEntries(
  //                 Object.entries(filtered[tag][state]).filter(([key, _]) =>
  //                   filter_e5s.includes(key)
  //                 )
  //             );
  //             filtered[tag][state] = filtered_by_e5;
  //           });
  //         });
  //       }
        
  //       selected_cold_storage_request_trend_obj[timestamp_id][type][language] = filtered
  //       if(filter_languages.length > 0 && !filter_languages.includes(language)){
  //         delete selected_cold_storage_request_trend_obj[timestamp_id][type][language]
  //       }
  //     });
  //     if(filter_type != '' && type != filter_type){
  //       delete selected_cold_storage_request_trend_obj[timestamp_id][type]
  //     }
  //   });
  // });

  // return selected_cold_storage_request_trend_obj
}

// async function get_users_obligation_history_data(start_time, end_time, accounts){
//   const selected_cold_storage_request_trends_files = data['cold_storage_obligations_records'].filter(function (time) {
//     return (parseInt(time) >= parseInt(start_time) && parseInt(time) <= parseInt(end_time))
//   });

//   var selected_cold_storage_request_trend_obj = {}
//   const keys = Object.keys(tag_price_index_values)
//   if(keys.length > 0){
//     keys.forEach(timestamp => {
//       if(parseInt(timestamp) >= parseInt(start_time) && parseInt(timestamp) <= parseInt(end_time)){
//         selected_cold_storage_request_trend_obj[timestamp] = structuredClone(tag_price_index_values[timestamp])
//       }
//     });
//   }

//   for(var i=0; i<selected_cold_storage_request_trends_files; i++){
//     const focused_file = selected_cold_storage_request_trends_files[i]
//     const object = await read_file(focused_file, 'user_obligations_stats_history')

//     Object.assign(selected_cold_storage_request_trend_obj, object);
//   }

//   const filtered_accounts_data = Object.fromEntries(
//     Object.entries(selected_cold_storage_request_trend_obj).filter(([key, _]) =>
//       accounts.includes(key)
//     )
//   )

//   accounts.forEach(account => {
//     const account_data = filtered_accounts_data[account]
//     Object.keys(account_data).forEach(time => {
//       if(parseInt(time) < parseInt(start_time) || parseInt(time) > parseInt(end_time)){
//         delete account_data[time]
//       }
//     });
//   });

//   return filtered_accounts_data
// }








async function get_sync_socket_data(filter_end_time, filter_start_time){
  const return_data = {}
  const time_keys = Object.keys(socket_data);

  time_keys.forEach(socket_data_time_key => {
    if(
      parseInt(socket_data_time_key) >= filter_end_time && 
      parseInt(socket_data_time_key) <= parseInt(filter_start_time) && 
      Object.keys(socket_data[socket_data_time_key]).length != 0
    ){
      return_data[socket_data_time_key] = socket_data[socket_data_time_key]
    }
  });

  var selected_cold_storage_request_stat_files = data['cold_storage_socket_data_records'].filter(function (time) {
    return (
      parseInt(time) >= parseInt(filter_end_time) && 
      parseInt(time) <= parseInt(filter_start_time)
    )
  }).reverse();

  var fetch_total = 0;
  for(var i=0; i<selected_cold_storage_request_stat_files.length; i++){
    const fetch_and_filter = async () => {
      const focused_file = selected_cold_storage_request_stat_files[i]
      const object = await read_file(focused_file, 'socket_data_history')
      const time_keys = Object.keys(object)
      time_keys.forEach(socket_data_time_key => {
        if(
          parseInt(socket_data_time_key) > filter_end_time && 
          Object.keys(object[socket_data_time_key]).length != 0
        ){
          return_data[socket_data_time_key] = object[socket_data_time_key]
        }
      });
      fetch_total--;
    }
    fetch_total++;
    fetch_and_filter()
  }

  while (fetch_total > 0) {
    if (fetch_total == 0) break;
    await new Promise(resolve => setTimeout(resolve, 500))
  }

  return return_data;
}

async function start_background_socket_sync(){
  if(beacon_chain_link == '' || beacon_chain_link == null) return;
  data['is_synching_socket_with_beacon'] = true;
  const step = 1000*60*60*24*3;
  const end_time = Date.now();
  const absolute_starting_time = 1757002694000;
  let starting_time = 1757002694000; // Thursday, September 4, 2025 4:18:14 PM

  if(data['cold_storage_socket_data_records'] != null && data['cold_storage_socket_data_records'].length > 0){
    starting_time = parseInt(data['cold_storage_socket_data_records'][data['cold_storage_socket_data_records'].length -1]);
  }
  
  while(starting_time < end_time){
    const filter_end_time = starting_time;
    const filter_start_time = starting_time + step;
    const { sync_data, trends_data } = await load_socket_data_from_beacon_node(filter_end_time, filter_start_time)
    
    for(var i=filter_end_time; i<filter_start_time; i += (24*60*60*1000)){
      const filtered = Object.fromEntries(
        Object.entries(sync_data).filter(([key]) => {
          const k = Number(key);
          return k >= i && k <= (i+(24*60*60*1000));
        })
      );

      const filtered_trends = Object.fromEntries(
        Object.entries(trends_data).filter(([key]) => {
          const k = Number(key);
          return k >= i && k <= (i+(24*60*60*1000));
        })
      );
      await stash_sync_socket_data_in_cold_storage(filtered, i+(24*60*60*1000))
      await stash_trend_socket_data_in_cold_storage(filtered_trends, i+(24*60*60*1000))
      await new Promise(resolve => setTimeout(resolve, 900))
    }

    starting_time += step;

    const total = end_time - absolute_starting_time;
    const level = starting_time - absolute_starting_time;
    data['socket_section_synchronization'] = (level / total) * 100;

    await new Promise(resolve => setTimeout(resolve, 4800))
  }

  data['is_synching_socket_with_beacon'] = false;
}

async function load_socket_data_from_beacon_node(filter_end_time, filter_start_time, tries=0){
  const params = new URLSearchParams({
    arg_string:JSON.stringify({filter_end_time, filter_start_time}),
  });
  const request = `${beacon_chain_link}/sync_socket_data?${params.toString()}`
  try{
    const response = await fetch(request);
    if (!response.ok) {
      throw new Error(`Failed to retrieve data. Status: ${response}`);
    }
    const return_data = await response.text();
    const obj = JSON.parse(return_data);
    // console.log('load_socket_data_from_beacon_node', 'trends data', obj['trends_data'])
    return { sync_data: obj['data'], trends_data: obj['trends_data'] }
  }
  catch(e){
    log_error(e)
    if(tries < 4){
      await new Promise(resolve => setTimeout(resolve, 2900))
      return await load_socket_data_from_beacon_node(filter_end_time, filter_start_time, tries+1)
    }
  }
}

async function stash_sync_socket_data_in_cold_storage(sync_socket_data, now){
  const keys = Object.keys(sync_socket_data)
  if(keys.length > 0){
    const records_file = await read_file('cold_storage_records_file', 'cold_storage_records_folder')
    const tag_records_file = await read_file('cold_storage_tag_records_file', 'cold_storage_tag_records_folder')
    const record_obj = {}
    keys.forEach(timestamp => {
      record_obj[timestamp] = structuredClone(sync_socket_data[timestamp])
      Object.keys(sync_socket_data[timestamp]).forEach(target_record => {
        if(records_file[now] == null){
          records_file[now] = []
        }
        records_file[now].push(target_record)
        Object.keys(sync_socket_data[timestamp][target_record]).forEach(object_hash => {
          if(sync_socket_data[timestamp][target_record][object_hash]['tags'] != null && 
            Array.isArray(sync_socket_data[timestamp][target_record][object_hash]['tags'])
          ){
            sync_socket_data[timestamp][target_record][object_hash]['tags'].forEach(recorded_tag => {
              if(tag_records_file[recorded_tag] == null){
                tag_records_file[recorded_tag] = []
              }
              tag_records_file[recorded_tag].push(now)
            });
          }
        });
      });
    });

    if(Object.keys(record_obj).length > 0){
      const old_object = await read_file(now, 'socket_data_history')
      Object.assign(record_obj, old_object)
      write_stat_to_cold_storage(record_obj, 'socket_data_history', 'cold_storage_socket_data_records', true, now)
    }

    await rewrite_file('cold_storage_records_file', 'cold_storage_records_folder', records_file)
    await rewrite_file('cold_storage_tag_records_file', 'cold_storage_tag_records_folder', tag_records_file)
  }
}

async function stash_trend_socket_data_in_cold_storage(tag_socket_data, now){
  const keys = Object.keys(tag_socket_data)
  if(keys.length > 0){
    console.log('stash_trend_socket_data_in_cold_storage', 'writing keys in cold storage', keys.length)
    if(Object.keys(tag_socket_data).length > 0){
      const recording_tags = []
      Object.keys(tag_socket_data).forEach(timestamp => {
        Object.keys(tag_socket_data[timestamp]).forEach(item_type => {
          Object.keys(tag_socket_data[timestamp][item_type]).forEach(item_lan => {
            Object.keys(tag_socket_data[timestamp][item_type][item_lan]).forEach(tag => {
              if(!recording_tags.includes(tag)) recording_tags.push(tag);
            });
          });
        });
      });

      add_tags_entries_to_file(recording_tags, now, 'cold_storage_trends_records')
    }

    if(Object.keys(tag_socket_data).length > 0){
      const old_object = await read_file(now, 'trends_stats_history')
      Object.assign(tag_socket_data, old_object)
      write_stat_to_cold_storage(tag_socket_data, 'trends_stats_history', 'cold_storage_trends_records', true, now)
      await new Promise(resolve => setTimeout(resolve, 2900))
    }
  }
}







async function update_user_obligation_data(){
  console.log('running update_user_obligation_data function...')
  const e5s = data['e']
  for(var j=0; j<e5s.length; j++){
    const e5 = e5s[j]
    const from_block = data[e5]['user_obligation_block_number'] || 0;

    const indexer_events = await filter_events(e5, 'E52', 'e4', {p1/* target_id */: 32/* 32(obligation_transaction_record) */, p3/* context */: 35}, {'p':'p7'/* block_number */, 'value':from_block})

    console.log('update_user_obligation_data', 'indexer events', indexer_events)

    const transfer_events = await filter_events(e5, 'H52', 'e1', {}, {'p':'p6'/* block_number */, 'value':from_block})

    const swap_events = await filter_events(e5, 'H5', 'e1', {}, {'p':'p6'/* block_number */, 'value':from_block})

    const get_default_depth = (number) => {
      var number_as_string = number.toString().toLocaleString('fullwide', {useGrouping:false})
      return Math.floor((number_as_string.length-1)/72)
    }

    const get_exchange_transfer_actions = (amount) => {
      var transaction_amount = amount.toString().toLocaleString('fullwide', {useGrouping:false})
      var transaction_amount_depth = get_default_depth(transaction_amount)

      var end = transaction_amount.length - 1
      var start = (end - 71) < 0 ? 0 : (end-71)

      var data = []
      for(var j=0; j<=transaction_amount_depth; j++){
        var depth_amount = bigInt(transaction_amount.substring(start, end+1)).toString().toLocaleString('fullwide', {useGrouping:false})
        var depth = j
        if(!bigInt(depth_amount).equals(0)){
          data.push({'amount':depth_amount, 'depth':depth})
        }

        end -= 72
        start -= 72
      }
      return data
    }

    const ensure_all_transfers_exist = (transfers) => {
      var all_existing = true;
      transfers.forEach(transfer => {
        const exchange = transfer['exchange']
        const amount = transfer['amount']
        const transfer_actions = get_exchange_transfer_actions(amount)

        transfer_actions.forEach(action => {
          const existing_events = transfer_events.filter((event) => { 
            return(
              event.returnValues.p1 == exchange && 
              action['amount'].toString() == event.returnValues.p4/* amount */.toString() &&
              action['depth'].toString() == event.returnValues.p7/* depth */.toString()
            )
          });
          if(existing_events.length == 0){
            all_existing = false;
          }
        });
      });

      return all_existing;
    }

    const get_updated_swap_transfer_amount_data = (transfer, filter_account, time) => {
      const exchange = transfer['exchange']
      const block_time = Math.min(parseInt(time)/1000)

      const filtered_events = swap_events.filter((event) => {
        return (
          parseInt(event.returnValues.p1) == parseInt(exchange) && 
          parseInt(event.returnValues.p3/* sender_account */) == parseInt(filter_account) &&
          parseInt(event.returnValues.p9/* timestamp */) >= block_time
        )
      })

      if(filtered_events.length == 0){
        return 0
      }

      const matching_event =  filtered_events.reduce((closest, current) => {
        const closestDiff = closest.returnValues.p9/* timestamp */ - block_time;
        const currentDiff = current.returnValues.p9/* timestamp */ - block_time;
        return currentDiff < closestDiff ? current : closest;
      });

      return matching_event.returnValues.p8/* amount */
    }

    const hashes = []
    const added_events = []
    indexer_events.forEach(event => {
      const hash = get_data_id_from_ecid(event.returnValues.p4)/* string_data */
      if(!hashes.includes(hash)){
        hashes.push(hash)
        added_events.push(event)
      }
    });
    const hash_data = await fetch_hashes_from_file_storage_or_memory(hashes)

    for(var e=0; e<hashes.length; e++){
      const cid = hashes[e]
      console.log('cid', cid)
      if(hash_data[cid] == null) continue;
      const container_data = JSON.parse(hash_data[cid])
      if(container_data != null){
        try{
          if(container_data['tags'] != null && container_data['tags']['obligation_data']){
            const obligation_object = container_data['tags']['obligation_data']
            const obligation_data = obligation_object['data']
            const data_to_be_signed = obligation_object['data_to_be_signed']
            const [time_string, data_hash, senders_address] = data_to_be_signed.split(':')
            const { accounts_signature, app_signature } = obligation_object['signature_object']
            const time = parseInt(time_string)
            const the_datas_hash = hash_my_data(JSON.stringify({'o':obligation_data}));

            if(the_datas_hash == data_hash){
              const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
              const derived_app_address = await web3.eth.accounts.recover(data_to_be_signed, app_signature)
              const derived_users_address = await web3.eth.accounts.recover(data_to_be_signed, accounts_signature)
              
              if(derived_app_address == privacy_address){
                const event_author_id = added_events[e].returnValues.p2/* sender_acc_id */
                const event_author_address = await get_accounts_address(event_author_id, e5)
                console.log('event_author_address:', event_author_address, 'derived_users_address:', derived_users_address, 'senders_address:', senders_address)

                if(event_author_address == derived_users_address && derived_users_address == senders_address){
                  console.log('sender valid, continuing to obligation_data', obligation_data)
                  for(var o=0; o<obligation_data.length; o++){
                    const obligation_promise_data = obligation_data[o];
                    const id = obligation_promise_data['id']
                    const hard_id = obligation_promise_data['hard_id']
                    const city = obligation_promise_data['city']
                    const region = obligation_promise_data['region']
                    const identifier = obligation_promise_data['identifier']
                    const confirm_transfers = obligation_promise_data['confirm_transfers']
                    const obligation_fulfiller = obligation_promise_data['obligation_fulfiller']
                    const obligation_fulfiller_address = obligation_promise_data['obligation_fulfiller_address'];
                    const promises = obligation_promise_data['promises']

                    let all_verified = true;
                    if(confirm_transfers == true){
                      if(hard_id == 'buy-sell-token' || hard_id == 'mint-certificate'){
                        const new_promises_obj = {}
                        Object.keys(promises).forEach(contract => {
                          const transfer = promises[contract]['transfers'][0]
                          const amount_received = get_updated_swap_transfer_amount_data(transfer, event_author_id, time)
                          if(amount_received != 0){
                            const new_final_object_value_transfer_data = []
                            const swap_token_id_amounts = transfer['swap_tokens_used']['amounts']
                            swap_token_id_amounts.forEach(amount => {
                              new_final_object_value_transfer_data.push({'exchange':transfer['exchange'], 'amount':bigInt(amount_received).multiply(amount)})
                            });
                            new_promises_obj[contract] = {
                              'proportions':promises[contract]['proportions'],
                              'transfers':new_final_object_value_transfer_data
                            }
                          }
                          else{
                            all_verified = false;
                          }
                        })
                        if(all_verified == true){
                          Object.keys(promises).forEach(contract => {
                            delete promises[contract]
                          });
                          Object.assign(promises, new_promises_obj)
                        }
                      }else{
                        Object.keys(promises).forEach(contract => {
                          const transfers = promises[contract]['transfers']
                          console.log('ensuring transfers exist', transfers)
                          const transfers_verified = ensure_all_transfers_exist(transfers);
                          console.log('ensuring transfers exist, transfers_verified', transfers_verified)
                          if(transfers_verified == false){
                            all_verified = false;
                          }
                        });
                      }
                    }
                    if(all_verified == true){
                      //record all the data...
                      console.log('recording all the data...')
                      const start_today = (Math.floor(parseInt(time) / (12*60*1000))) * (12*60*1000)
                      const contracts = Object.keys(promises)

                      for(var c=0; c<contracts.length; c++){
                        const contract = contracts[c];
                        console.log('recording for contract: ', contract)
                        const contracts_promises = promises[contract]
                        if(user_obligation_records[start_today] == null){
                          user_obligation_records[start_today] = {}
                        }
                        if(user_obligation_records[start_today][contract] == null){
                          user_obligation_records[start_today][contract] = {}
                        }
                        if(user_obligation_records[start_today][contract][obligation_fulfiller_address] == null){
                          user_obligation_records[start_today][contract][obligation_fulfiller_address] = {}
                        }
                        user_obligation_records[start_today][contract][obligation_fulfiller_address][identifier] = {
                          id, hard_id, obligation_fulfiller, e5, contracts_promises, time, city, region
                        }
                      }
                      console.log('user obligation records have been set.', user_obligation_records)
                    }
                    else{
                      console.log('transfers have not been verified. One of the transfers is missing on the blockchain.')
                    }
                  }
                }
                else{
                  console.log('author of event and derived address do not match')
                }
              }
              else{
                console.log('invalid privacy address')
              }
            }
            else{
              console.log('hash mismatch, data was tampered with.')
            }
          }
        }
        catch(e){
          log_error(e)
        }
      }else{
        console.log('container_data is empty...')
      }
    }

    data[e5]['user_obligation_block_number'] = data[e5]['current_block']['E52'+'e4']
  }
}

function set_old_account_obligations_data_in_cold_storage(){
  const keys = Object.keys(user_obligation_records)
  if(keys.length > 0){
    const record_obj = {}
    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    now.setHours(0, 0, 0, 0);
    const cutoff_timestamp = now.getTime();
    keys.forEach(timestamp => {
      if(parseInt(timestamp) < cutoff_timestamp){
        record_obj[timestamp] = structuredClone(user_obligation_records[timestamp])
        delete user_obligation_records[timestamp]
      }
    });

    if(Object.keys(record_obj).length > 0){
      const recording_tags = []
      Object.keys(record_obj).forEach(timestamp => {
        Object.keys(record_obj[timestamp]).forEach(contract => {
          if(!recording_tags.includes(contract)) recording_tags.push(contract);
            Object.keys(record_obj[timestamp][contract]).forEach(fulfiler_address => {
              if(!recording_tags.includes(fulfiler_address)) recording_tags.push(fulfiler_address);
              Object.keys(record_obj[timestamp][contract][fulfiler_address]).forEach(identifier => {
                const obligation_fulfiller = record_obj[timestamp][contract][fulfiler_address][identifier]['obligation_fulfiller']
                if(!recording_tags.includes(obligation_fulfiller)) recording_tags.push(obligation_fulfiller);
              });
            });
        });
      });

      const file_name = Date.now()
      add_tags_entries_to_file(recording_tags, file_name, 'cold_storage_account_obligations_records')

      write_stat_to_cold_storage(record_obj, 'account_obligations_stats_history', 'cold_storage_account_obligations_records', true, file_name)
    }
  }
}

async function get_accounts_obligation_history_data(start_time, end_time, filter_addresses, filter_contracts, obligation_fulfiller_account_ids){
  const all_selected_cold_storage_request_trends_files = data['cold_storage_account_obligations_records'].filter(function (time) {
    return (parseInt(time) >= parseInt(start_time) && parseInt(time) <= parseInt(end_time))
  });

  const selected_cold_storage_request_trends_files = await filter_provided_entry_files_for_tags_specified('cold_storage_account_obligations_records', all_selected_cold_storage_request_trends_files, filter_addresses.concat(filter_contracts, obligation_fulfiller_account_ids))

  var selected_cold_storage_request_obligation_obj = {}
  const keys = Object.keys(user_obligation_records)
  console.log('get_accounts_obligation_history_data', 'user_obligation_records', user_obligation_records)
  if(keys.length > 0){
    keys.forEach(timestamp => {
      if(parseInt(timestamp) >= parseInt(start_time) && parseInt(timestamp) <= parseInt(end_time)){
        selected_cold_storage_request_obligation_obj[timestamp] = structuredClone(user_obligation_records[timestamp])
      }
    });
  }

  const filter_function = (selected_object) => {
    const timestamp_ids = Object.keys(selected_object)
    timestamp_ids.forEach(timestamp_id => {
      const contracts = Object.keys(selected_object[timestamp_id])
      
      contracts.forEach(contract => {
        const obligation_fulfiller_addresses = Object.keys(selected_object[timestamp_id][contract]);
        
        obligation_fulfiller_addresses.forEach(obligation_fulfiller_address => {
          const original = selected_object[timestamp_id][contract][obligation_fulfiller_address]
          
          const filtered = obligation_fulfiller_account_ids.length > 0 ? Object.fromEntries(
            Object.entries(original).filter(([_, value]) =>
              obligation_fulfiller_account_ids.includes(value['obligation_fulfiller']+value['e5'])
            )
          ) : structuredClone(original);
          
          selected_object[timestamp_id][contract][obligation_fulfiller_address] = filtered
          if(filter_addresses.length > 0 && !filter_addresses.includes(obligation_fulfiller_address)){
            delete selected_object[timestamp_id][contract][obligation_fulfiller_address]
          }
        });
        
        if(filter_contracts.length > 0 && !filter_contracts.includes(contract)){
          delete selected_object[timestamp_id][contract]
        }
      });
    });
    return selected_object
  }

  selected_cold_storage_request_obligation_obj = filter_function(selected_cold_storage_request_obligation_obj)

  let count = 0
  for(var i=0; i<selected_cold_storage_request_trends_files.length; i++){
    const focused_file = selected_cold_storage_request_trends_files[i]
    const write = async () => {
      const object = await read_file(focused_file, 'account_obligations_stats_history')
      Object.assign(selected_cold_storage_request_obligation_obj, filter_function(object));
      count++
    }
    write();
  }

  await new Promise(resolve => {
    const checkReady = () => {
      if (count == selected_cold_storage_request_trends_files.length) {
        resolve();
      } else {
        setTimeout(checkReady, 100);
      }
    };
    checkReady();
  });

  console.log('get_accounts_obligation_history_data', 'selected_cold_storage_request_obligation_obj', selected_cold_storage_request_obligation_obj)

  return selected_cold_storage_request_obligation_obj;

  // const timestamp_ids = Object.keys(selected_cold_storage_request_obligation_obj)
  // timestamp_ids.forEach(timestamp_id => {
  //   const contracts = Object.keys(selected_cold_storage_request_obligation_obj[timestamp_id])
    
  //   contracts.forEach(contract => {
  //     const obligation_fulfiller_addresses = Object.keys(selected_cold_storage_request_obligation_obj[timestamp_id][contract]);
      
  //     obligation_fulfiller_addresses.forEach(obligation_fulfiller_address => {
  //       const original = selected_cold_storage_request_obligation_obj[timestamp_id][contract][obligation_fulfiller_address]
        
  //       const filtered = obligation_fulfiller_account_ids.length > 0 ? Object.fromEntries(
  //         Object.entries(original).filter(([_, value]) =>
  //           obligation_fulfiller_account_ids.includes(value['obligation_fulfiller']+value['e5'])
  //         )
  //       ) : structuredClone(original);
        
  //       selected_cold_storage_request_obligation_obj[timestamp_id][contract][obligation_fulfiller_address] = filtered
  //       if(filter_addresses.length > 0 && !filter_addresses.includes(obligation_fulfiller_address)){
  //         delete selected_cold_storage_request_obligation_obj[timestamp_id][contract][obligation_fulfiller_address]
  //       }
  //     });
      
  //     if(filter_contracts.length > 0 && !filter_contracts.includes(contract)){
  //       delete selected_cold_storage_request_obligation_obj[timestamp_id][contract]
  //     }
  //   });
  // });

  // return selected_cold_storage_request_obligation_obj
  
}

function process_obligation_data_for_contract_into_metrics_info(data){
  const { all_entries, region_city_metrics_object } = process_obligation_data(data);
  const contracts_in_data = Object.keys(all_entries);

  //process all entries first and generate graph data
  const contract_datapoint_data = {}
  const contract_region_general_info_data = {}
  for(var c=0; c<contracts_in_data.length; c++){
    const contract = contracts_in_data[c];
    const contract_entries = sortByAttributeDescending(all_entries[contract], 'time').reverse();

    contract_datapoint_data[contract] = generate_obligation_datapoints(contract_entries)
    contract_region_general_info_data[contract] = get_contract_region_information(region_city_metrics_object[contract])
  }

  return { contract_datapoint_data, contract_region_general_info_data }
}

function process_obligation_data(data){
  const all_entries = {}
  const region_city_metrics_object = {}
  Object.keys(data).forEach(time => {
    Object.keys(data[time]).forEach(contract => {
      Object.keys(data[time][contract]).forEach(obligation_fulfiller_address => {
        Object.keys(data[time][contract][obligation_fulfiller_address]).forEach(identifier => {
          const entry = data[time][contract][obligation_fulfiller_address][identifier]
          if(all_entries[contract] == null){
            all_entries[contract] = []
          }
          all_entries[contract].push(entry)
          
          const entrys_city = entry['city']
          const entrys_region = entry['region']
          if(region_city_metrics_object[contract] == null){
            region_city_metrics_object[contract] = {}
          }
          if(region_city_metrics_object[contract][entrys_region] == null){
            region_city_metrics_object[contract][entrys_region] = {}
          }
          if(region_city_metrics_object[contract][entrys_region][entrys_city] == null){
            region_city_metrics_object[contract][entrys_region][entrys_city]  = []
          }
          region_city_metrics_object[contract][entrys_region][entrys_city].push(entry)
        });
      });
    });
  });
  return { all_entries, region_city_metrics_object }
}

function generate_obligation_datapoints(contract_entries){
  const day_period = (1000*60*60*24)
  const entry_groups = {}

  for(var e=0; e<contract_entries.length; e++){
    const focused_entry = contract_entries[e];
    const focused_entry_time = focused_entry['time'];
    const time_group = Math.floor(focused_entry_time / day_period);
    if(entry_groups[time_group] == null){
      entry_groups[time_group] = []
    }
    entry_groups[time_group].push(focused_entry)
  }

  const data = []
  const entry_groups_keys = Object.keys(entry_groups)
  for(var i=0; i<entry_groups_keys.length; i++){
    const focused_entry_group_item = entry_groups_keys[i];
    const focused_entry_group_item_count = entry_groups[focused_entry_group_item].length;
    data.push(focused_entry_group_item_count);

    if(i==entry_groups_keys.length-1){
      // const diff = Math.floor(Date.now() / day_period) - parseInt(entry_groups_keys[i])
      for(var t=0; t<20; t+=1){
        data.push(data[data.length-1]*0.99)  
      }
    }else{
      const diff = entry_groups_keys[i+1] - entry_groups_keys[i]
      for(var t=0; t<diff; t+=(day_period/10)){
        data.push(data[data.length-1]*0.99)      
      }
    }
  }


  var xVal = 1, yVal = 0, original_y_val = 0;
  var dps = [];
  var noOfDps = 100;
  var largest = 0;
  var factor = Math.round(data.length/noOfDps) +1;
  for(var i = 0; i < noOfDps; i++) {
    if(i < 100 && data.length > 200){
      var sum = 0
      var slice = data.slice(factor * xVal, factor * (xVal+1))
      for(var j = 0; j < slice.length; j++) {
          sum += slice[j]
      }
      var result = isNaN(parseInt(sum / slice.length)) ? 0 : parseInt(sum / slice.length)
      original_y_val = result
      // yVal =  parseInt(bigInt(result).multiply(100).divide(largest))
      yVal = result
    }
    else{
      original_y_val = data[factor * xVal]
      // yVal = parseInt(bigInt(data[factor * xVal]).multiply(100).divide(largest))
      yVal = data[factor * xVal]
    }
    if(yVal > largest){
      largest = yVal
    }
    var indicator = parseFloat(original_y_val).toFixed(3)+' entries'
    if(yVal != null){
      if(i%(Math.round(noOfDps/3)) == 0 && i != 0 && yVal != 0){
        dps.push({x: xVal,y: yVal, indexLabel:""+indicator});//
      }else{
        dps.push({x: xVal, y: yVal});//
      }
      xVal++;
    } 
  }

  const chart_starting_time = entry_groups_keys.length == 0 ? (Date.now() - 1000*60*60*24) : (entry_groups_keys[0] * day_period)

  const chart_ending_time = entry_groups_keys.length == 0 ? Date.now() : (entry_groups_keys[entry_groups_keys.length-1] * day_period)

  return { dps, largest, starting_time: chart_starting_time, ending_time: chart_ending_time }
}

function get_contract_region_information(contract_region_entry_data){
  const regions_found = Object.keys(contract_region_entry_data)
  const regional_transfer_data = {'token_data':{}, 'id_data':{}}
  const city_transfer_data = {'token_data':{}, 'id_data':{}}
  
  for(var r=0; r<regions_found.length; r++){
    const focused_region = regions_found[r];
    const regions_city_data = contract_region_entry_data[focused_region];
    const cities_in_region = Object.keys(regions_city_data)
    
    for(var c=0; c<cities_in_region.length; c++){
      const focused_city = cities_in_region[c];
      const citys_entries = contract_region_entry_data[focused_region][focused_city];
      
      citys_entries.forEach(entry => {
        const promise = entry['contracts_promises']
        const entry_id = entry['id']
        const transfers = promise['transfers']
        const proportions =  promise['proportions'].reduce((acc, curr) => bigInt(acc).add(curr), 0)
        
        if(regional_transfer_data['token_data'][focused_region] == null){
          regional_transfer_data['token_data'][focused_region] = {}
          regional_transfer_data['id_data'][focused_region] = {}
        }

        if(city_transfer_data['token_data'][focused_city] == null){
          city_transfer_data['token_data'][focused_city] = {}
          city_transfer_data['id_data'][focused_city] = {}
        }

        if(regional_transfer_data['id_data'][focused_region][entry_id] == null){
          regional_transfer_data['id_data'][focused_region][entry_id] = 0;
        }
        regional_transfer_data['id_data'][focused_region][entry_id]++;

        if(city_transfer_data['id_data'][focused_city][entry_id] == null){
          city_transfer_data['id_data'][focused_city][entry_id] = 0;
        }
        city_transfer_data['id_data'][focused_city][entry_id]++;

        transfers.forEach(transfer => {
          const exchange = transfer['exchange']
          const amount = bigInt(transfer['amount']).multiply(proportions).divide('100e16')

          if(regional_transfer_data['token_data'][focused_region][exchange] == null){
            regional_transfer_data['token_data'][focused_region][exchange] = bigInt(0)
          }
          regional_transfer_data['token_data'][focused_region][exchange] = bigInt(regional_transfer_data['token_data'][focused_region][exchange]).plus(amount)

          if(city_transfer_data['token_data'][focused_city][exchange] == null){
            city_transfer_data['token_data'][focused_city][exchange] = bigInt(0)
          }
          city_transfer_data['token_data'][focused_city][exchange] = bigInt(city_transfer_data['token_data'][focused_city][exchange]).plus(amount)
        });
      });
    }
  }

  return { regional_transfer_data, city_transfer_data }
}








async function fetch_voter_account_weights(static_poll_data, poll_votes){
  /* 
    static_poll_data: {
      ...
      public_contracts: {
        E5 : contract_id
      },-------------
      max_voter_weight: int(eg. 3500),---------------
      default_voter_weight: int(eg 35),--------------
      tag_appearance_multiplier: {
        tag1: int(eg. 10),
        tag2: int(eg. 15)
      }------------
      tag_moved_token_amount_multiplier: {
        token_e5_id: int(eg. 1),
      },------------
      tag_moved_token_amount_anchor_amount: {
        token_e5_id: int(eg 1000)
      },------------
      obligation_count_start_time: int(eg. 1772477290),------------
      obligation_count_end_time: int(eg. [end-of-previous-year]),---------
      public_contract_deadlines: {
        contract_e5_id : str(eg 1:1)
      },----------------
      accepted_obligation_types: []-------------
      custom_account_weights: { 'E35:1002':5 }

      ----------------------e----------------------

      - total amount of tokens moved will be calculated and verified for the time period between the start time and end time values.
      - after amounts are validated and verified, each account voter will have a specific object with a mapping of the tokens to amounts theyve moved and a mapping of the tags to the count theyve moved.
      - anchor amounts will be used, a value the total amount moved will be divided by to obtain the amount weight.
      -if no public_contracts are specified, all voters will have a weight of 1
    }
  */


  const voter_weight_data = {}
  const e5s = Object.keys(poll_votes)
  
  for(var i=0; i<e5s.length; i++){
    const e5 = e5s[i]
    const vote_events = poll_votes[e5]
    const public_contracts = static_poll_data.public_contracts || {}
    
    if(voter_weight_data[e5] == null){
      voter_weight_data[e5] = {}
    }

    const default_voter_weight = static_poll_data.default_voter_weight || 1
    vote_events.forEach(event_item => {
      const account_id = parseInt(event_item.returnValues.p2/* sender_acc_id */)
      voter_weight_data[e5][account_id] = default_voter_weight
    });

    if(public_contracts[e5] != null){
      const contract_id = public_contracts[e5];
      const participated_accounts = Object.keys(voter_weight_data[e5])
      const start_time = static_poll_data.obligation_count_start_time
      const end_time = static_poll_data.obligation_count_end_time
      const filter_contracts = [contract_id+e5]
      const obligation_fulfilment_payment_deadline_time = static_poll_data.public_contract_deadlines[(contract_id+e5)]

      const end_time_proceeding_year = new Date(end_time).getFullYear() + 1; 
      const startOfYear = new Date(end_time_proceeding_year, 0, 1).getTime(); // Month is 0-indexed
      const day = obligation_fulfilment_payment_deadline_time.split(':')[0]
      const month = obligation_fulfilment_payment_deadline_time.split(':')[1]
      const endOfYear = new Date(`${end_time_proceeding_year}-${month<10 ? '0'+month : month}-${day<10 ? '0'+day : day}`).getTime();

      const transfer_events = await filter_events(e5, 'H52', 'e1', {p2/* sender */: process_array_for_indexer_query(participated_accounts), p3/* receiver */: contract_id}, {});

      const get_default_depth = (number) => {
        var number_as_string = number.toString().toLocaleString('fullwide', {useGrouping:false})
        return Math.floor((number_as_string.length-1)/72)
      }

      const get_exchange_transfer_actions = (amount) => {
        var transaction_amount = amount.toString().toLocaleString('fullwide', {useGrouping:false})
        var transaction_amount_depth = get_default_depth(transaction_amount)

        var end = transaction_amount.length - 1
        var start = (end - 71) < 0 ? 0 : (end-71)

        var data = []
        for(var j=0; j<=transaction_amount_depth; j++){
          var depth_amount = bigInt(transaction_amount.substring(start, end+1)).toString().toLocaleString('fullwide', {useGrouping:false})
          var depth = j
          if(!bigInt(depth_amount).equals(0)){
            data.push({'amount':depth_amount, 'depth':depth})
          }

          end -= 72
          start -= 72
        }
        return data
      }

      const ensure_all_transfers_exist = (transfers_object) => {
        var all_existing = true;
        const exchanges = Object.keys(transfers_object)
        exchanges.forEach(exchange => {
          const amount = transfers_object[exchange]
          const transfer_actions = get_exchange_transfer_actions(amount)

          transfer_actions.forEach(action => {
            const existing_events = transfer_events.filter((event) => { 
              return(
                event.returnValues.p1 == exchange && 
                action['amount'].toString() == event.returnValues.p4/* amount */.toString() &&
                action['depth'].toString() == event.returnValues.p7/* depth */.toString() &&
                parseInt(event.returnValues.p5/* timestamp */) >= parseInt(startOfYear/1000) &&
                parseInt(event.returnValues.p5/* timestamp */) <= parseInt(endOfYear/1000)
              )
            });
            if(existing_events.length == 0){
              all_existing = false;
            }
          });
        });

        return all_existing;
      }

      const obligation_fulfiller_account_ids = []
      participated_accounts.forEach(account => {
        const e5_account = account+e5
        if(!obligation_fulfiller_account_ids.includes(e5_account)){
          obligation_fulfiller_account_ids.push(e5_account)
        }
      });

      const voter_obligation_history = await get_accounts_obligation_history_data(start_time, end_time, [], filter_contracts, obligation_fulfiller_account_ids)
      
      const sorted_voter_obligation_data = sort_obligation_history_for_each_account(voter_obligation_history, static_poll_data.accepted_obligation_types)

      const existing_obligation_accounts = Object.keys(sorted_voter_obligation_data);
      const valid_voter_accounts = []
      const amounts_transacted = {}
      for(var e=0; e<existing_obligation_accounts.length; e++){
        const focused_e5_account = existing_obligation_accounts[e];
        const amounts_claimed_by_voter = calculate_amount_claimed(sorted_voter_obligation_data[focused_e5_account]);
        const has_amount_been_paid_in_year = ensure_all_transfers_exist(amounts_claimed_by_voter);

        if(has_amount_been_paid_in_year == true){
          if(!valid_voter_accounts.includes(focused_e5_account)){
            valid_voter_accounts.push(focused_e5_account)
            amounts_transacted[focused_e5_account] = amounts_claimed_by_voter
          }
        }
      }

      for(var v=0; v<valid_voter_accounts.length; v++){
        const e5_account = valid_voter_accounts[v];
        const account = parseInt(e5_account.split('E')[0])
        const account_amounts = amounts_transacted[e5_account]
        const account_tags = get_used_tags_data(sorted_voter_obligation_data[e5_account])
        const tag_appearance_multiplier = static_poll_data.tag_appearance_multiplier
        const tag_moved_token_amount_multiplier = static_poll_data.tag_moved_token_amount_multiplier
        const tag_moved_token_amount_anchor_amount = static_poll_data.tag_moved_token_amount_anchor_amount

        const account_total_weight = 0;
        Object.keys(account_tags).forEach(tag => {
          const applied_multiplier = tag_appearance_multiplier[tag] || 0
          account_total_weight = bigInt(account_total_weight).add(bigInt(account_tags[tag]).multiply(applied_multiplier))
        });

        Object.keys(account_amounts).forEach(exchange => {
          if(tag_moved_token_amount_multiplier[exchange] != null && tag_moved_token_amount_anchor_amount[exchange] != null){
            const applied_multiplier = bigInt(account_amounts[exchange]).multiply(tag_moved_token_amount_multiplier[exchange]).divide(tag_moved_token_amount_anchor_amount[exchange])
            account_total_weight += applied_multiplier;
          }
        });

        voter_weight_data[e5][account] += account_total_weight
      }
    }

    const max_voter_weight = static_poll_data.max_voter_weight || 1
    Object.keys(voter_weight_data[e5]).forEach(account => {
      if(voter_weight_data[e5][account] > max_voter_weight){
        voter_weight_data[e5][account] = max_voter_weight;
      }
    });
  }

  if(static_poll_data.custom_account_weights != null){
    Object.keys(static_poll_data.custom_account_weights).forEach(e5_account => {
      const account_e5 = e5_account.split(':')[0]
      const account = e5_account.split(':')[1]
      const custom_weight = static_poll_data.custom_account_weights[e5_account]
      if(voter_weight_data[account_e5] != null && voter_weight_data[account_e5][account] != null) voter_weight_data[account_e5][account] = custom_weight;
    });
  }

  return voter_weight_data
}

function sort_obligation_history_for_each_account(data, accepted_obligation_types){
  const update_object = {}
  Object.keys(data).forEach(time => {
    Object.keys(data[time]).forEach(contract => {
      Object.keys(data[time][contract]).forEach(obligation_fulfiller_address => {
        Object.keys(data[time][contract][obligation_fulfiller_address]).forEach(identifier => {
          const entry = data[time][contract][obligation_fulfiller_address][identifier]
          if(accepted_obligation_types.includes(entry['hard_id']) || accepted_obligation_types.length == 0){
            if(update_object[entry['obligation_fulfiller']] == null){
              update_object[entry['obligation_fulfiller']] = {}
            }
            update_object[entry['obligation_fulfiller']][identifier] = entry;
          }
        });
      });
    });
  });
  return update_object
}

function calculate_amount_claimed(user_obligation_data){
  const totals_obj = {}
  const entries = Object.keys(user_obligation_data)
  entries.forEach(entry => {
    const entry_data = user_obligation_data[entry]
    const contracts_promise = entry_data['contracts_promises']
    const transfers = contracts_promise['transfers']
    const proportions = contracts_promise['proportions']
    transfers.forEach(transfer => {
      const exchange = transfer['exchange']
      const amount = transfer['amount']
      if(totals_obj[exchange] == null){
        totals_obj[exchange] = bigInt(0)
      }
      let obligation_amount = bigInt(0)
      let active_amount = bigInt(0).plus(amount)
      proportions.forEach(proportion => {
        const obligation = bigInt(active_amount).multiply(proportion).divide('100e16')
        obligation_amount = bigInt(obligation_amount).plus(obligation)
        active_amount = bigInt(active_amount).minus(obligation)
      });
      totals_obj[exchange] = bigInt(totals_obj[exchange]).plus(obligation_amount)
    }); 
  });

  return totals_obj
}

function get_used_tags_data(user_obligation_data){
  const entries = Object.keys(user_obligation_data)
  const used_keyword_count = {}
  entries.forEach(entry => {
    const entry_data = user_obligation_data[entry]
    const contracts_promise = entry_data['contracts_promises']
    const keywords = contracts_promise['keywords'] || [];
    keywords.forEach(keyword => {
      if(used_keyword_count[keyword] == null){
        used_keyword_count[keyword] = 0
      }
      used_keyword_count[keyword] ++;
    });
  });

  return used_keyword_count
}

async function mock_fetch_voter_account_weights(static_poll_data, e5_account_ids){
  const poll_votes = {}

  e5_account_ids.forEach(account_id => {
    const account = parseInt(account_id.split('E')[0])
    const e5 = 'E'+account_id.split('E')[1]
    if(poll_votes[e5] == null){
      poll_votes[e5] = []
    }
    const event = {e5: e5, returnValues:{p1:0, p2: account, p3:0, p4:'', p5:0, p6:0, p7:0}}
    poll_votes[e5].push(event)
  });

  return await fetch_voter_account_weights(static_poll_data, poll_votes)
}






function add_tags_entries_to_file(tags, file, context){
  if(entry_file_pointers[context] == null){
    entry_file_pointers[context] = {}
  }
  entry_file_pointers[context][file] = tags;
}

function set_old_entry_file_pointers_data_in_cold_storage(){
  const keys = Object.keys(entry_file_pointers)
  if(keys.length > 0){
    const clone = structuredClone(entry_file_pointers)
    keys.forEach(key => {
      delete entry_file_pointers[key]
    });
    if(Object.keys(clone).length > 0){
      write_stat_to_cold_storage(clone, 'entry_file_pointers_history', 'cold_storage_entry_file_pointers_records', true)
    }
  }
}

async function filter_provided_entry_files_for_tags_specified(context, files_to_check, tags){
  const all_cold_storage_files = data['cold_storage_entry_file_pointers_records']

  const default_files = files_to_check.filter((name) => {
    return (parseInt(name) <= 1774451566000) 
    /* the files added before tracking began should be added by default */
  })

  const selected_cold_storage_entry_file_pointer_files = [].concat(default_files)

  const filter_function = (object) => {
    const selected_context_data = object[context] || {}
    const keys = Object.keys(selected_context_data)
    keys.forEach(file_item => {
      if(files_to_check.includes(file_item)){
        const recorded_tags = selected_context_data[file_item] || [];
        recorded_tags.forEach(tag_item => {
          if(tags.includes(tag_item) && !selected_cold_storage_entry_file_pointer_files.includes(file_item)){
            selected_cold_storage_entry_file_pointer_files.push(file_item)
          }
        });
      }
    });
  }
  filter_function(entry_file_pointers)

  let count = 0
  for(var i=0; i<all_cold_storage_files.length; i++){
    const focused_file = all_cold_storage_files[i]
    const write = async () => {
      const object = await read_file(focused_file, 'entry_file_pointers_history')
      filter_function(object);
      count++
    }
    write();
  }

  await new Promise(resolve => {
    const checkReady = () => {
      if (count == all_cold_storage_files.length) {
        resolve();
      } else {
        setTimeout(checkReady, 100);
      }
    };
    checkReady();
  });

  return selected_cold_storage_entry_file_pointer_files;
}

function cache_read_file(object_data, file_name){
  cached_file_data[file_name] = {
    'data':object_data,
    'time':Date.now(),
    'name':file_name,
    'size':get_object_size_in_mbs(object_data)
  }
}

function get_cache_file_if_any(file_name){
  if(cached_file_data[file_name] != null){
    cached_file_data[file_name]['time'] = Date.now()
    return cached_file_data[file_name]['data']
  }
}

function delete_cached_file_data_if_too_large(){
  const MAX_SIZE_MB = 135;
  let currentSize = get_object_size_in_mbs(cached_file_data);

  const get_size_of_entries = (sortedEntries) => {
    var size = 0
    console.log('cache_read_file', 'checking size...')
    sortedEntries.forEach(entry_item => {
      size += entry_item['size']
    });
    console.log('cache_read_file', 'size of sortedEntries', size)
    return size
  }
  
  if(currentSize > MAX_SIZE_MB){
    const entries = Object.entries(cached_file_data);
    const sortedEntries = entries.sort((a, b) => a[1].time - b[1].time);
    console.log('cache_read_file', 'checking sorted entries', sortedEntries.length)
    for (const [key, value] of sortedEntries) {
      if (currentSize <= MAX_SIZE_MB) break;      
      delete cached_file_data[key];
      currentSize = get_size_of_entries(sortedEntries);
    }
  }
}






async function translateBatch(items, direction) {
  const res = await fetch("http://127.0.0.1:8000/translate_batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, direction }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.translations; // array, same order as input
}

async function begin_translation_work(payload, direction){
  if(payload.length == 0) return []
  const working_payload = []
  const working_result = []
  const index_mapping = {}
  const hashes = []
  payload.forEach((element, index) => {
    const hash = hash_my_data(JSON.stringify(element))
    if(cached_translations[hash] != null){
      working_result.push(cached_translations[hash]['data'])
      cached_translations[hash]['time'] = Date.now()
    }else{
      index_mapping[working_payload.length] = index
      working_payload.push(element)
      working_result.push('e')
    }
    hashes.push(hash)
  });
  const results = await translateBatch(working_payload, direction);
  results.forEach((element, index) => {
    const original_index = index_mapping[index]
    working_result[original_index] = element
    const original_element = payload[original_index];
    const hash = hashes[original_index]
    cached_translations[hash] = {
      'data':element,
      'time': Date.now()
    }
  });
  return working_result;
}

function clear_old_translated_objects(){
  const MAX_SIZE_MB = 135;
  let currentSize = get_object_size_in_mbs(cached_translations);
  
  if(currentSize > MAX_SIZE_MB){
    const entries = Object.entries(cached_translations);
    const sortedEntries = entries.sort((a, b) => a[1].time - b[1].time);
    for (const [key, value] of sortedEntries) {
      if (currentSize <= MAX_SIZE_MB) break;    
      delete cached_file_data[key];
      currentSize = get_object_size_in_mbs(cached_translations);
    }
  }
}








const noCache = (res, filePath) => {
  if (filePath.endsWith('index.html') || filePath.endsWith('asset-manifest.json')) {
    res.setHeader('Cache-Control', 'no-store');
  } 
  else if (filePath.includes(`${path.sep}static${path.sep}`)) {
    // CRA filenames are content-hashed, safe to cache hard
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
};

function useDir(dir) {
  staticHandler = express.static(dir, { index: 'index.html', setHeaders: noCache });
}

async function fetchOrigin(p, { optional = false } = {}) {
  const valid_versions = data['valid_webapp_updates'] || []
  let default_origin = ORIGIN
  if(valid_versions.length > 0){
    for(var v=0; v<valid_versions.length; v++){
      const version_object = valid_versions[v]
      const reference_link = version_object.reference_link
      if(reference_link != null && reference_link != ''){
        default_origin = reference_link
      }
    }
  }
  const url = `${default_origin}${p}${p.includes('?') ? '&' : '?'}_=${Date.now()}`;
  const res = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(360_000),
  });

  const isHtmlFile = /\.html?$/i.test(p);
  const looksLikeSpaFallback =
    !isHtmlFile && (res.headers.get('content-type') || '').includes('text/html');

  if (!res.ok || looksLikeSpaFallback) {
    if (optional) return null;
    throw new Error(`${res.status} fetching ${p}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

function extractVersion(html) {
  const m = html.match(/<meta[^>]+name=["']version["'][^>]*content=["']([^"']*)["']/i)
         || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']version["']/i);
  // fall back to a content hash if the meta tag is ever missing
  return m ? m[1] : crypto.createHash('sha1').update(html).digest('hex');
}

async function writeFileDeep(root, relPath, buf) {
  const full = path.join(root, relPath);
  if (!full.startsWith(root)) return; // path traversal guard
  await fs_promises.mkdir(path.dirname(full), { recursive: true });
  await fs_promises.writeFile(full, buf);
}

async function syncSite() {
  if (syncing) return;
  syncing = true;
  try {
    const indexBuf = await fetchOrigin('/index.html');
    const html = indexBuf.toString('utf8');
    const version = extractVersion(html);

    if (version === current.version) return; // nothing new

    const valid_versions = data['valid_webapp_updates'] || []
    const existing = valid_versions.find(e => e.version_text == version);
    if(current.version != null && existing == null) return;

    console.log(`New version detected: ${current.version} -> ${version}`);

    
    let toDownload;
    const full = await fetchOrigin('/file-manifest.json', { optional: true });
    if (full) {
      toDownload = JSON.parse(full.toString('utf8')).files;
    } else {
      const manifest = JSON.parse((await fetchOrigin('/asset-manifest.json')).toString('utf8'));
      toDownload = Object.values(manifest.files || {})
        .filter((f) => f && !f.endsWith('.map'))
        .map((f) => (f.startsWith('/') ? f : `/${f}`));
    }
    toDownload = toDownload.filter((f) => f !== '/index.html');

    const safeName = String(version).replace(/[^a-zA-Z0-9._-]/g, '_');
    const tmpDir = path.join(CACHE_ROOT, `tmp-${safeName}-${Date.now()}`);
    const finalDir = path.join(CACHE_ROOT, `v-${safeName}`);
    await fs_promises.mkdir(tmpDir, { recursive: true });
    await writeFileDeep(tmpDir, 'index.html', indexBuf);

    console.log(`Downloading ${toDownload.length} files...`);
    const skipped = [];

    const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
    const trustedHashes = data['version_file_hashes']?.[version]
    async function downloadOne(p) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const buf = await fetchOrigin(p);
          if(trustedHashes != null){
            const expected = trustedHashes[p];
            if (expected && sha256(buf) !== expected) {
              throw new Error(`Hash mismatch for ${p}`);  // aborts sync, keeps old version
            }
          }
          await writeFileDeep(tmpDir, p, buf);
          return;
        } catch (err) {
          if (err.message.startsWith('404')) {
            skipped.push(p);              // genuinely missing: skip it
            return;
          }
          if (attempt === 3) throw err;   // network/timeout: fail the sync
          await new Promise((r) => setTimeout(r, 1000 * attempt));
        }
      }
    }

    const BATCH = 6;
    for (let i = 0; i < toDownload.length; i += BATCH) {
      await Promise.all(toDownload.slice(i, i + BATCH).map(downloadOne));
      console.log(`  ${Math.min(i + BATCH, toDownload.length)}/${toDownload.length}`);
    }

    if (skipped.length) console.warn(`Skipped ${skipped.length} missing file(s):`, skipped);
    if(skipped.length > 0) return;

    // atomic-ish swap: only now does the new build go live
    await fs_promises.rm(finalDir, { recursive: true, force: true });
    await fs_promises.rename(tmpDir, finalDir);

    const oldDir = current.dir;
    current = { dir: finalDir, version };
    useDir(finalDir);
    await fs_promises.writeFile(POINTER_FILE, JSON.stringify(current));

    if (oldDir && oldDir !== finalDir) {
      setTimeout(() => fs_promises.rm(oldDir, { recursive: true, force: true }).catch(() => {}), 60_000);
    }
    console.log(`Now serving version ${version}`);
  } catch (err) {
    console.error('Sync failed (still serving previous version):', err.message);
  } finally {
    syncing = false;
  }
}

async function boot() {
  await fs_promises.mkdir(CACHE_ROOT, { recursive: true });

  // resume from disk after a restart so the site is served instantly
  try {
    const saved = JSON.parse(await fs_promises.readFile(POINTER_FILE, 'utf8'));
    await fs_promises.access(saved.dir);
    current = saved;
    useDir(saved.dir);
    console.log(`Resumed cached version ${saved.version}`);
  } catch {}

  await syncSite();
  setInterval(syncSite, POLL_MS);
}

async function track_version_hashes(){
  try{
    const indexBuf = await fetchOrigin('/index.html');
    const html = indexBuf.toString('utf8');
    const version = extractVersion(html);
    if(data['version_file_hashes']?.[version] != null) return;

    const full = await fetchOrigin('/file-manifest.json', { optional: true });
    if (full) {
      const hashes = JSON.parse(full.toString('utf8')).hashes;
      if(hashes != null){
        if(data['version_file_hashes'] == null){
          data['version_file_hashes'] = {}
        }
        if(data['version_file_hashes'][version] == null){
          data['version_file_hashes'][version] = hashes
        }
      }
    }
  }
  catch(e){
    logg(e)
  }
}








async function load_contract_obligation_general_info(contract_e5_id, deadline_date_time){
  const e5 = 'E' + contract_e5_id.split('E')[1]
  const contract_id = parseInt(contract_e5_id.split('E')[0])
  const target_data = await get_socket_data([contract_e5_id], 1771762377000, [], [], [], [], '', '', '', '', 1024*153, Date.now(), 'contract_subscription_log');

  const registered_accounts = [];
  const process_obligation_message = (message, object_hash) => {
    if(hash_message_for_id(message) != object_hash) return;
    const ipfs = JSON.parse(message.data)
    const account = ipfs['sender_account'] + ipfs['sender_account_e5'];
    const is_subscribing = ipfs['is_subscribing']
    if(is_subscribing){
      if(!registered_accounts.includes(account)) registered_accounts.push(account);
    }else{
      const index = registered_accounts.indexOf(account)
      if(index != -1){
        registered_accounts.splice(index, 1);
      }
    }
  }

  if(target_data != null){
    const entries = Object.keys(target_data)
    for(var j=0; j<entries.length; j++){
      const time_entry = entries[j]
      const target_entries = Object.keys(target_data[time_entry])
      for(var k=0; k<target_entries.length; k++){
        const target_entry = target_entries[k]
        const object_hashes = Object.keys(target_data[time_entry][target_entry])
        for(var i=0; i<object_hashes.length; i++){
          const object_hash = object_hashes[i]
          const object_data = target_data[time_entry][target_entry][object_hash]
          if(object_data['type'] == 'contract_subscription_log'){
            process_obligation_message(object_data, object_hash)
          }
        }
      }
    }
  }

  const now = new Date();
  const startOfPrevYearUTC = Date.UTC(now.getUTCFullYear() - 1, 0, 1, 0, 0, 0, 0);
  const previous_year_in_seconds = Math.floor(startOfPrevYearUTC / 1000);

  const start_of_this_year = Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0);
  const this_year_in_seconds = Math.floor(start_of_this_year / 1000);

  const all_transfer_events = await filter_events(e5, 'H52', 'e1', {p3/* receiver */: contract_id}, {'p':'p5', 'value':this_year_in_seconds});

  const obligation_data = await get_accounts_obligation_history_data(previous_year_in_seconds, this_year_in_seconds, [], [contract_e5_id], registered_accounts)

  const certificate_obligation_data = await get_socket_data(['certificate_assessment'],
  1771762377000, [contract_e5_id], [], [], [], '', '', '', '', 1024*153, Date.now())

  const certificate_assessments = {}
  const process_certificate_obligation_data = (message, object_hash) => {
    if(hash_message_for_id(message) != object_hash) return;
    const ipfs_data = JSON.parse(message.data)
    if(ipfs_data['contract_obj'] == contract_e5_id){
      if(certificate_assessments[ipfs_data['balance_query_id']] == null){
        certificate_assessments[ipfs_data['balance_query_id']] = {}
      }
      if(certificate_assessments[ipfs_data['balance_query_id']][ipfs_data['balance_query_depth']] == null){
        certificate_assessments[ipfs_data['balance_query_id']][ipfs_data['balance_query_depth']] = ipfs_data
      }else{
        if(certificate_assessments[ipfs_data['balance_query_id']][ipfs_data['balance_query_depth']]['time'] < ipfs_data['time']){
          certificate_assessments[ipfs_data['balance_query_id']][ipfs_data['balance_query_depth']] = ipfs_data
        }
      }
    }
  }

  if(certificate_obligation_data != null){
    const entries = Object.keys(certificate_obligation_data)
    for(var j=0; j<entries.length; j++){
      const time_entry = entries[j]
      const target_entries = Object.keys(certificate_obligation_data[time_entry])
      for(var k=0; k<target_entries.length; k++){
        const target_entry = target_entries[k]
        const object_hashes = Object.keys(certificate_obligation_data[time_entry][target_entry])
        for(var i=0; i<object_hashes.length; i++){
          const object_hash = object_hashes[i]
          const object_data = certificate_obligation_data[time_entry][target_entry][object_hash]
          if(object_data['type'] == 'certificate_assessment'){
            process_certificate_obligation_data(object_data, object_hash)
          }
        }
      }
    }
  }

  const update_object = {}
  const process_user_obligation_data = (data) => {
    Object.keys(data).forEach(time => {
      Object.keys(data[time]).forEach(contract => {
        Object.keys(data[time][contract]).forEach(obligation_fulfiller_address => {
          Object.keys(data[time][contract][obligation_fulfiller_address]).forEach(identifier => {
            const entry = data[time][contract][obligation_fulfiller_address][identifier]
            const fulfiler = entry['obligation_fulfiller']+e5;
            const contracts_promise = entry['contracts_promises']
            const transfers = contracts_promise['transfers']
            const proportions = contracts_promise['proportions']
            if(update_object[fulfiler] != null){
              update_object[fulfiler] = {}
            }
            transfers.forEach((transfer, index) => {
              const exchange = transfer['exchange']
              const amount = transfer['amount']
              if(update_object[fulfiler][exchange] == null){
                update_object[fulfiler][exchange] = bigInt(0)
              }
              let obligation_amount = bigInt(0)
              let active_amount = bigInt(0).plus(amount)
              proportions.forEach(proportion => {
                const extra_obligation_proportion = contracts_promise['progressive_proportions'] == null ? 0 : contracts_promise['progressive_proportions'][index][proportion]
                const final_proportion = bigInt(proportion).plus(extra_obligation_proportion)
                const obligation = bigInt(active_amount).multiply(final_proportion).divide('100e16')
                obligation_amount = bigInt(obligation_amount).plus(obligation)
                active_amount = bigInt(active_amount).minus(obligation)
              });
              update_object[fulfiler][exchange] = bigInt(update_object[fulfiler][exchange]).plus(obligation_amount)
            })
          });
        });
      });
    });
  }
  process_user_obligation_data(obligation_data)


  const process_user_certificate_obligation_data = async () => {
    const logged_assessments = []
    const exchanges = []
    const exchange_types = {}
    Object.keys(certificate_assessments).forEach(certificate_object_id => {
      Object.keys(certificate_assessments[certificate_object_id]).forEach(depth => {
        const assessment = certificate_assessments[certificate_object_id][depth]
        logged_assessments.push(assessment)
        exchanges.push(assessment['balance_query_id'])
        exchange_types[assessment['balance_query_id']] = assessment['type']
      });
    });

    const all_certificate_transfer_events = await filter_events(e5, 'H52', 'e1'/* Transfer */, {p1/* exchange */: process_array_for_indexer_query(exchanges)}, {});

    const all_certificate_update_balance_events = await filter_events(e5, 'H52', 'e2'/* UpdatedBalance */, {p1/* exchange */: process_array_for_indexer_query(exchanges)}, {});

    const all_certificate_action_events = []
    all_certificate_update_balance_events.forEach(event_item => {
      const exchange = event_item.returnValues.p1
      const sender = 0;
      const receiver = event_item.returnValues.p2/* receiver */
      const type = 'mint'
      const time = parseInt(event_item.returnValues.p4/* timestamp */)
      const depth = event_item.returnValues.p6/* depth */
      let amount = event_item.returnValues.p3/* new_balance */
      if(exchange_types[exchange] == 'certificate'){
        amount = bigInt('100e16')
      }
      
      if(time < this_year_in_seconds){
        all_certificate_action_events.push({
          exchange, sender, receiver, type, time, depth, amount
        })
      }
    });
    all_certificate_transfer_events.forEach(event_item => {
      const exchange = event_item.returnValues.p1
      const sender = event_item.returnValues.p2/* sender */
      const receiver = event_item.returnValues.p3/* receiver */
      const type = 'transfer'
      const time = parseInt(event_item.returnValues.p5/* timestamp */)
      const depth = event_item.returnValues.p7/* depth */
      let amount = event_item.returnValues.p4/* amount */
      if(exchange_types[exchange] == 'certificate'){
        amount = bigInt('100e16')
      }
      
      if(time < this_year_in_seconds){
        all_certificate_action_events.push({
          exchange, sender, receiver, type, time, depth, amount
        })
      }
    });

    const sorted_certificate_transfer_events = sortByAttributeDescending(all_certificate_action_events, 'time');
    const balance_ledger = {} //balance_ledger[event_obj.receiver][event_obj.exchange][event_obj.depth]
    sorted_certificate_transfer_events.forEach(event_obj => {
      //initialize a receiver if none exists
      if(balance_ledger[event_obj.receiver] == null){
        balance_ledger[event_obj.receiver] = {}
      }
      //inititalize an exchange entry if none exists
      if(balance_ledger[event_obj.receiver][event_obj.exchange] == null){
        balance_ledger[event_obj.receiver][event_obj.exchange] = {}
      }

      if(balance_ledger[event_obj.receiver][event_obj.exchange][event_obj.depth] == null){
        balance_ledger[event_obj.receiver][event_obj.exchange][event_obj.depth] = bigInt(0)
      }
      if(event_obj.type == 'mint'){
        //if mint(which should be the first event for each exchange), credit the amount for the receiver
        balance_ledger[event_obj.receiver][event_obj.exchange][event_obj.depth] = bigInt(balance_ledger[event_obj.receiver][event_obj.exchange][event_obj.depth]).plus(event_obj.amount)
      }else{
        //if transfer, change the balances for the sender and receiver.
        balance_ledger[event_obj.sender][event_obj.exchange][event_obj.depth] = bigInt(balance_ledger[event_obj.sender][event_obj.exchange][event_obj.depth]).minus(event_obj.amount)

        if(bigInt(balance_ledger[event_obj.sender][event_obj.exchange][event_obj.depth]).isZero()){
          delete balance_ledger[event_obj.sender][event_obj.exchange][event_obj.depth]
        }

        if(Object.keys(balance_ledger[event_obj.sender][event_obj.exchange]).length == 0){
          delete balance_ledger[event_obj.sender][event_obj.exchange]
        }

        if(Object.keys(balance_ledger[event_obj.sender]).length == 0){
          delete balance_ledger[event_obj.sender]
        }

        balance_ledger[event_obj.receiver][event_obj.exchange][event_obj.depth] = bigInt(balance_ledger[event_obj.receiver][event_obj.exchange][event_obj.depth]).minus(event_obj.amount)
      }
    });

    const balance_ledger_for_contract_subscribers = {}
    Object.keys(balance_ledger).forEach(receiver => {
      const e5_account = receiver+e5
      if(registered_accounts.includes(e5_account)){
        balance_ledger_for_contract_subscribers[receiver] = balance_ledger[receiver]
      }
    });

    Object.keys(balance_ledger_for_contract_subscribers).forEach(account_id => {
      Object.keys(balance_ledger_for_contract_subscribers[account_id]).forEach(balance_query_id => {
        Object.keys(Object.keys(balance_ledger_for_contract_subscribers[account_id][balance_query_id])).forEach(balance_query_depth => {
          const transfers = certificate_assessments[balance_query_id]?.[balance_query_depth]?.['price_data']
          const proportions = certificate_assessments[balance_query_id]?.[balance_query_depth]?.['promises']
          const ownership_stake = balance_ledger_for_contract_subscribers[account_id][balance_query_id][balance_query_depth]
          if(transfers != null){
            const fulfiler = account_id+e5;
            if(update_object[fulfiler] != null){
              update_object[fulfiler] = {}
            }
            transfers.forEach(transfer => {
              const exchange = transfer['id']
              const amount = transfer['amount']
              if(update_object[fulfiler][exchange] == null){
                  update_object[fulfiler][exchange] = bigInt(0)
              }
              let obligation_amount = bigInt(0)
              proportions.forEach(proportion => {
                  const obligation = bigInt(amount).multiply(proportion).divide('100e16')
                  obligation_amount = bigInt(obligation_amount).plus(obligation).multiply(ownership_stake).divide('100e16')
              });
              update_object[fulfiler][exchange] = bigInt(update_object[fulfiler][exchange]).plus(obligation_amount)
            });
          }
        });
      });
    });

  }
  await process_user_certificate_obligation_data()



  const get_default_depth = (number) => {
    var number_as_string = number.toString().toLocaleString('fullwide', {useGrouping:false})
    return Math.floor((number_as_string.length-1)/72)
  }

  const get_exchange_transfer_actions = (amount) => {
    var transaction_amount = amount.toString().toLocaleString('fullwide', {useGrouping:false})
    var transaction_amount_depth = get_default_depth(transaction_amount)

    var end = transaction_amount.length - 1
    var start = (end - 71) < 0 ? 0 : (end-71)

    var data = []
    for(var j=0; j<=transaction_amount_depth; j++){
      var depth_amount = bigInt(transaction_amount.substring(start, end+1)).toString().toLocaleString('fullwide', {useGrouping:false})
      var depth = j
      if(!bigInt(depth_amount).equals(0)){
        data.push({'amount':depth_amount, 'depth':depth})
      }

      end -= 72
      start -= 72
    }
    return data
  }

  const ensure_all_transfers_exist = (transfers, transfer_events) => {
    var all_existing = true;
    transfers.forEach(transfer => {
      const exchange = transfer['exchange']
      const amount = transfer['amount']
      const transfer_actions = get_exchange_transfer_actions(amount)

      transfer_actions.forEach(action => {
        const existing_events = transfer_events.filter((event) => { 
          return(
            event.returnValues.p1 == exchange && 
            action['amount'].toString() == event.returnValues.p4/* amount */.toString() &&
            action['depth'].toString() == event.returnValues.p7/* depth */.toString()
          )
        });
        if(existing_events.length == 0){
          all_existing = false;
        }
      });
    });

    return all_existing;
  }

  const unfulfilled_accounts = []
  const fulfiled_accounts = []
  const total_amounts = {}
  const total_unfulfiled_amounts = {}
  const unfulfiled_accounts_owed_amounts = {}

  for(var i=0; i<registered_accounts.length; i++){
    const focused_account = registered_accounts[i];
    const account_id = parseInt(focused_account.split('E')[0])

    const transfer_events = all_transfer_events.filter((event) => {
      return (
        event.returnValues.p2/* sender */ == account_id &&
        event.returnValues.p3/* receiver */ == contract_id && 
        event.returnValues.p5/* timestamp */ >= this_year_in_seconds &&
        event.returnValues.p5/* timestamp */ <= deadline_date_time
      )
    })

    const focused_account_data = update_object[focused_account] || {}
    const exchanges_logged = Object.keys(focused_account_data)
    const transfers = []
    exchanges_logged.forEach(exchange => {
      transfers.push({'exchange':exchange, 'amount':focused_account_data[exchange]})
    });

    const do_all_transfers_exist = ensure_all_transfers_exist(transfers, transfer_events)
    if(do_all_transfers_exist == false){
      unfulfilled_accounts.push(account_id)
      unfulfiled_accounts_owed_amounts[account_id] = transfers
      transfers.forEach(transfer => {
        if(total_unfulfiled_amounts[transfer['exchange']] == null){
          total_unfulfiled_amounts[transfer['exchange']] = bigInt(0);
        }
        total_unfulfiled_amounts[transfer['exchange']] = bigInt(total_unfulfiled_amounts[transfer['exchange']]).plus(transfer['amount']);
      });
    }else{
      fulfiled_accounts.push(account_id)
      transfers.forEach(transfer => {
        if(total_amounts[transfer['exchange']] == null){
          total_amounts[transfer['exchange']] = bigInt(0);
        }
        total_amounts[transfer['exchange']] = bigInt(total_amounts[transfer['exchange']]).plus(transfer['amount']);
      });
    }
  }

  return {
    fulfiled_accounts: fulfiled_accounts,
    unfulfilled_accounts: unfulfilled_accounts,
    total_amounts: total_amounts,
    total_unfulfiled_amounts: total_unfulfiled_amounts,
    unfulfiled_pending_data: unfulfiled_accounts_owed_amounts,
    from: previous_year_in_seconds,
    to: this_year_in_seconds,
    time: Date.now()
  }
}

function hash_message_for_id(message){
  const message_string = (JSON.stringify(message, (_, v) => typeof v === 'bigint' ? v.toString() : v));
  return hash_my_data(message_string)
}

async function confirm_signature(signature, signature_data, address){
  const web3 = data['E25']['url'] != null ? new Web3(data['E25']['web3'][data['E25']['url']]): new Web3(data['E25']['web3']);
  try{
    var original_address = await web3.eth.accounts.recover(signature_data.toString(), signature)
    if(original_address.toString() != address.toString()){
      log_error({stack:`message signature is invalid, signer address: ${original_address}, required address: ${address}`})
      return false
    }
    return true
  }catch(e){
    log_error(e)
    console.log(e)
    return false
  }
}

function is_message_time_valid(message){
  if(message.time == null || isNaN(message.time)) return false;
  if(message.time > (Date.now()/1000) - (60 * 10) && message.time < Date.now()/1000){
    return true
  }
  log_error({stack:'message time is invalid, '+message.time > (Date.now()/1000) - (60 * 10)+' '+message.time < Date.now()/1000})
  return false;
}







async function update_webapp_proposal_data(){
  const e5 = 'E35'
  const indexer_events = await filter_events(e5, 'E52', 'e4', {p1/* target_id */: 38/* 38(webapp_update_registry) */}, {})
  if(indexer_events.length > 0){
    const latest_event = indexer_events.reverse()[0];
    const author = latest_event.returnValues.p2/* sender_acc_id */
    const block_number = latest_event.returnValues.p7/* block_number */

    const valid_participants = await filter_events(e5, 'G52', 'e2', {p1/* contract_id */: 1193, p3/* action */: 3/* enter_contract */, p2/* sender_acc */: author}, {})

    if(valid_participants.length > 0){
      const latest_entry = valid_participants.reverse()[0]
      const expiry_time = latest_entry.returnValues.p4/* expiry */

      if(expiry_time > Date.now()/1000){
        //author is part of international contract.
        const hash = get_data_id_from_ecid(latest_event.returnValues.p4)/* string_data */
        const hash_data = await fetch_hashes_from_file_storage_or_memory([hash])
        if(hash_data != null){
          const cid = hash
          const container_data = JSON.parse(hash_data[cid])
          if(container_data != null){
            if(container_data['tags'] != null && container_data['tags']['webapp_update_object']){
              const webapp_update_object = container_data['tags']['webapp_update_object']
              const reference_link = webapp_update_object['reference_link']
              const version_text = webapp_update_object['version_text']
              const proposal_events = await filter_events(e5, 'G5', 'e1', {p1/* contract_id */: 1193, p6/* block_number */: block_number, p4/* sender_account_id */: author}, {})
              const proposal_id = proposal_events[0].returnValues.p2/* proposal_object_id */

              if(data['webapp_update_proposal_data'] == null){
                data['webapp_update_proposal_data'] = []
              }
              const existing_item = data['webapp_update_proposal_data'].find(e => e.proposal_id == proposal_id)
              if(existing_item == null){
                data['webapp_update_proposal_data'].push({
                  reference_link, version_text, proposal_id, author, block_number
                });
              }
            }
          }
        }
      }
    }
  }

  //update submitted proposals that have achieved consensus
  if(data['webapp_update_proposal_data'] != null){
    const webapp_update_proposals = data['webapp_update_proposal_data'];
    const proposal_ids = webapp_update_proposals.map(e => e.proposal_id)
    if(proposal_ids.length > 0){
      const submitted_proposal_events = await filter_events(e5, 'G52', 'e3', {p2/* contract_id */: 1193, p1/* proposal_id */: process_array_for_indexer_query(proposal_ids) }, {})

      const valid_webapp_updates = []
      submitted_proposal_events.forEach(event_item => {
        const proposal = event_item.returnValues.p1/* proposal_id */
        const its_object = webapp_update_proposals.find(e => e.proposal_id == proposal)
        if(its_object != null){
          valid_webapp_updates.push(its_object)
        }
      });

      const sorted_valid_webapp_updates = sortByAttributeDescending(valid_webapp_updates, 'block_number');
      data['valid_webapp_updates'] = sorted_valid_webapp_updates
    }
  }

}

async function fetch_prepurchase_balance(contract_id, contract_e5, sender_address){
  try{
    const indexer_events = await filter_events(contract_e5, 'E52', 'e5', {p1/* target_id */: contract_id}, {})
    const first_event = indexer_events[0]
    const hash = get_data_id_from_ecid(first_event.returnValues.p4/* string_data */)
    const hash_data = await fetch_hashes_from_file_storage_or_memory([hash])
    const container_data = JSON.parse(hash_data[hash])
    const pre_purchase_credit_value = container_data['tags']['credits_price_data']
    const exchanges_for_pre_purchase_events = pre_purchase_credit_value.map(pe => pe['id'])


    const pre_purchase_record_events = await filter_events(contract_e5, 'E52', 'e4', {p1/* target_id */:30/* 30(contract_prepurchase_credits_sale) */, p3/* context */:contract_id, p4/* string_data */:sender_address}, {})

    const pre_purchase_transfer_events = await filter_events(contract_e5, 'H52', 'e1', {p1/* exchange */:process_array_for_indexer_query(exchanges_for_pre_purchase_events), p3/* receiver */:contract_id}, {})

    const prepurchase_awards_events = await filter_events(contract_e5, 'H52', 'e5', {p2/* awward_receiver */:contract_id, p4/* metadata */:sender_address}, {})

    const target = 'pre_purchase|'+contract_id+contract_e5
    const my_emitted_transactions = await fetch_all_socket_emissions(target, [sender_address], [])

    const sorted_final_pre_purchase_transfer_events = get_sorted_final_pre_purchase_transfer_events(pre_purchase_credit_value, pre_purchase_transfer_events)

    const all_transfers = [];
    const used_blocks = [];
    pre_purchase_record_events.forEach(event_item => {
      const block = event_item.returnValues.p7/* block_number */
      const time = event_item.returnValues.p6/* timestamp */
      const transfer_amount = event_item.returnValues.p5/* int_data */
      
      const award_events = prepurchase_awards_events.filter(item => item.returnValues.p6/* block_number */ == block && item.returnValues.p3/* awward_context */ == transfer_amount && item.returnValues.p4/* metadata */ == sender_address);

      if(award_events.length != 0){
        const award_sender = award_events[0].returnValues.p1/* awward_sender */

        const transfer_events = sorted_final_pre_purchase_transfer_events.filter(item => item.returnValues.p6/* block_number */ == block && item.returnValues.p4/* amount */ == transfer_amount && item.returnValues.p2/* sender */ == award_sender && !used_blocks.includes(block));

        if(transfer_events.length > 0){
          all_transfers.push({'action':'in', 'time':time, 'amount':parseInt(transfer_amount)})
          used_blocks.push(block)
        }
      }
    });

    my_emitted_transactions.forEach(message => {
      const amount = JSON.parse(message.data)['amount']
      all_transfers.push({'action':'out', 'time':message['time'], 'amount':parseInt(amount)})
    });

    const sorted_transactions = sortByAttributeDescending(all_transfers, 'time').reverse()

    var balance = 0;
    sorted_transactions.forEach(tx => {
      if(tx['action'] == 'in'){
        balance += tx['amount']
      }else{
        balance -= tx['amount']
      }
    });

    return { balance, logs: my_emitted_transactions, error:'', stack:''};
  }
  catch(e){
    return { balance:0, logs: [], error: e.toString(), stack: e.stack }
  }
}

function get_sorted_final_pre_purchase_transfer_events(pre_purchase_credit_value, pre_purchase_transfer_events){
  const transfer_purchase_object = {}
  const price_object = {}
  pre_purchase_credit_value.forEach(price_item => {
    price_object[price_item['id']] = price_item['amount']
  });
  pre_purchase_transfer_events.forEach(event_item => {
    const exchange = event_item.returnValues.p1/* exchange */
    const block_number = parseInt(event_item.returnValues.p6/* block_number */)
    const amount = event_item.returnValues.p4/* amount */
    const sender = event_item.returnValues.p2/* sender */
    if(transfer_purchase_object[block_number] == null){
      transfer_purchase_object[block_number] = {}
    }
    transfer_purchase_object[block_number][exchange] = {
      amount, sender
    }
  });

  const final_pre_purchase_transfer_events = []
  Object.keys(transfer_purchase_object).forEach(block_number => {
    let credits = -1
    let sender = null
    Object.keys(transfer_purchase_object[block_number]).forEach(exchange => {
      const purchase_amount = transfer_purchase_object[block_number][exchange].amount;
      const fee_for_that_exchange = price_object[exchange.toString()];
      const credits_count = bigInt(purchase_amount).divide(fee_for_that_exchange)
      if(credits == -1 || bigInt(credits).greater(credits_count)){
        credits = credits_count
        sender = transfer_purchase_object[block_number][exchange].sender;
      }
    });
    if(credits != -1 && sender != null){
      final_pre_purchase_transfer_events.push({
        block: block_number,
        returnValues: { p6/* block_number */: block_number, p4/* amount */: credits, p2/* sender */: sender}
      })
    }
  });
  
  return sortByAttributeDescending(final_pre_purchase_transfer_events, 'block').reverse()
}














/* endpoint for returning E5 event data tracked by the node */
app.get(`/${endpoint_info['events']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_users_key, registered_user } = await process_request_params(req.params, req.ip);
  var limit = data['event_data_request_limit'];
  if(privacy_signature == 'e'){
    //apply rate limits
    const rate_limit_results = ip_limits(req.ip)
    if(rate_limit_results.success == false){
      return res.status(429).json({ message: rate_limit_results.message});
    }
    limit = 35
  }
  else{
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send((JSON.stringify({ message: 'Invalid signature', success:false })));
      return;
    }
  }
  try{
    const arg_string = privacy_signature == 'e' ? req.query.arg_string: await decrypt_secure_data(req.query.arg_string, registered_users_key)

    var arg_obj = JSON.parse(arg_string)
    var requests = arg_obj.requests
    const load_limit = (arg_obj.load_limit == null || isNaN(arg_obj.load_limit)) ? 1_000_000_000 : parseInt(arg_obj.load_limit)
    var p = arg_obj.p
    var known = arg_obj.known
    
    var filtered_events_array = []
    var block_heights = []
    if(requests.length > limit){
      res.send((JSON.stringify({ message: 'request count exceeded limit', success:false })));
      return;
    }
    for(var i=0; i<requests.length; i++){
      var requested_e5 = requests[i]['requested_e5']
      var requested_contract = requests[i]['requested_contract']
      var requested_event_id = requests[i]['requested_event_id']
      var filter = requests[i]['filter']
      var from_filter = requests[i]['from_filter']

      var filtered_events = await filter_events(requested_e5, requested_contract, requested_event_id, filter, from_filter)
      filtered_events_array.push(filtered_events.slice(0, load_limit))
      var block_id = data[requested_e5]['current_block'][requested_contract+requested_event_id]
      block_heights.push(block_id)
    }

    var item_data = p != null ? (p == 'comment' ? await load_comment_data(filtered_events_array, known) : await load_object_data(filtered_events_array, known)) : {}
    
    var obj = {'data':filtered_events_array, 'hash_data':item_data, 'block_heights':block_heights, success:true}
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/events')
    return res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    console.log(e)
    res.send((JSON.stringify({ message: 'Invalid arg string', success:false })));
  }
});//ok

/* endpoint for returning E5 hash data stored */
app.get(`/${endpoint_info['data']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_users_key, registered_user } = await process_request_params(req.params, req.ip);
  var limit = 1024;
  if(privacy_signature == 'e'){
    //apply rate limits
    const rate_limit_results = ip_limits(req.ip)
    if(rate_limit_results.success == false){
      return res.status(429).json({ message: rate_limit_results.message});
    }
    limit = 35
  }
  else{
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send((JSON.stringify({ message: 'Invalid signature', success:false })));
      return;
    }
  }
  
  try{
    const arg_string = privacy_signature == 'e' ? req.query.arg_string: await decrypt_secure_data(req.query.arg_string, registered_users_key)

    var arg_obj = JSON.parse(arg_string)
    var hashes = arg_obj.hashes
    if(hashes.length > limit){
      res.send((JSON.stringify({ message: 'request count exceeded limit', success:false })));
      return;
    }
    var hash_data = await fetch_hashes_from_file_storage_or_memory(hashes)
    var obj = {'data':hash_data, success:true}
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/data')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }catch(e){
    console.log(e)
    res.send((JSON.stringify({ message: 'Invalid arg string', success:false })));
  }
});//ok

/* endpoint for filtering tracked E5 objects by specified tags */
app.get(`/${endpoint_info['tags']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_users_key, registered_user } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(await encrypt_call_result(JSON.stringify({ message: 'Invalid signature', success:false }), registered_users_key));
    return;
  }
  try{
    const arg_string = await decrypt_secure_data(req.query.arg_string, registered_users_key)
    var arg_obj = JSON.parse(arg_string)
    var tags = arg_obj.tags
    var target_type = arg_obj.target_type
    var language = arg_obj.language == null ? 'en' : arg_obj.language
    var state = arg_obj.state == null ? '0x' : arg_obj.state
    var ids = await search_for_object_ids_by_tags(tags, target_type, language, state)
    var obj = {'data':ids, success:true}
    if(arg_obj.known_hashes != null && arg_obj.max_post_bulk_load_count != null && ids.length > 0){
      const extra_data = await get_id_objects_and_hash_data(ids, target_type, arg_obj.known_hashes, arg_obj.indexing_hash, arg_obj.max_post_bulk_load_count)
      obj['extra_data'] = extra_data
    }
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/tags')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }catch(e){
    console.log(e)
    res.send(await encrypt_call_result(JSON.stringify({ message: 'Invalid arg string' , success:false}), registered_users_key));
  }
});//ok

/* enpoint for checking if node is online */
app.get(`/${endpoint_info['marco']}`, async (req, res) => {
  //apply rate limits
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    // return res.status(429).json({ message: rate_limit_results.message});
  }
  var ipfs_hashes = load_count
  var storage_accounts_length = Object.keys(data['storage_data']).length
  var booted = app_key != '' && app_key != null
  var e5_data = {}
  data['e'].forEach(e5 => {
    var e5_data_clone = structuredClone(data[e5])
    delete e5_data_clone['block_hashes']
    delete e5_data_clone['reorgs']
    delete e5_data_clone['web3']
    e5_data[e5] = e5_data_clone
  });
  
  // var files = fs.existsSync('./backup_data/') ? fs.readdirSync('./backup_data/') : []
  // var log_files = fs.existsSync('./logs/') ? fs.readdirSync('./logs/') : []
  var files_obj = { /* 'data':files, 'log_data':log_files */ }
  var encrypted_files_obj = JSON.stringify(files_obj)
  const total_ram = Math.floor(os.totalmem() / (1024 * 1024))
  // manual_rewrite()

  var obj = {
    "readme":"if youre reading this, dont worry; this information is supposed to be public.",
    'ipfs_hashes':`${number_with_commas(ipfs_hashes)}`,
    'tracked_E5s':data['e'],//
    'storage_accounts':storage_accounts_length,// 
    'target_storage_purchase_recipient_account':data['target_storage_purchase_recipient_account'],// 
    'max_buyable_capacity':data['max_buyable_capacity'],//
    'target_account_e5':data['target_account_e5'],//
    'price_per_megabyte':data['price_per_megabyte'],
    'start_up_time':start_up_time,//
    'booted':booted,//
    'total_files_stored':data['metrics']['total_files_stored'],
    'total_space_utilized':data['metrics']['total_space_utilized'],
    'e5_data':e5_data,
    'custom_gateway':data['custom_gateway'],
    'encrypted_files_obj':encrypted_files_obj,
    'unlimited_basic_storage':data['unlimited_basic_storage'],
    'color_metrics':data['color_metrics'],
    'storage': await get_maximum_available_disk_space(),
    'free_default_storage':data['free_default_storage'],
    'target_storage_recipient_accounts':data['target_storage_recipient_accounts'],
    'version':version,
    'privacy_address':privacy_address,
    'total_ram':total_ram,
    'cold_storage_memory_stats':data['cold_storage_memory_stats'],
    'cold_storage_request_stats':data['cold_storage_request_stats'],
    'platform':os.platform(),
    'hash_data_request_limit':data['hash_data_request_limit'],
    'event_data_request_limit':data['event_data_request_limit'],
    'block_mod':data['block_mod'],
    'ip_request_time_limit':data['ip_request_time_limit'],
    'block_record_sync_time_limit':data['block_record_sync_time_limit'],
    'auto_certificte_renewal_enabled': AUTO_CERTIFICATE_RENEWAL_ENABLED,
    'endpoint_updates_enabled': ENPOINT_UPDATES_ENABLED,
    'certificate_expiry_time':data['certificate_expiry_time'],
    'network_speed_in_mbps':data['network_speed_in_mbps'],
    'network_interface':data['network_interface'],
    'node_public_key':server_public_key,
    'target_minimum_balance_amounts':data['target_minimum_balance_amounts'],
    'target_storage_space_unit_denomination_multiplier':data['target_storage_space_unit_denomination_multiplier'],
    'target_storage_streaming_multiplier':data['target_storage_streaming_multiplier'],
    'socket_section_synchronization':data['socket_section_synchronization'],
    'is_synching_socket_with_beacon':data['is_synching_socket_with_beacon'],
    // 'e25_rpc_urls':data['E25']['web3'],
    // 'e25_selected_rpc':data['E25']['url'],
    'vapid_public_key':VAPID_PUBLIC_KEY_RESOURCE,
    'mesh_network_size':Object.keys(node_connection_map).length,
    //'webapp_update_proposal_data':data['webapp_update_proposal_data'],
    //'valid_webapp_updates':data['valid_webapp_updates'],
    success:true
  }
  var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
  record_request('/marco')
  res.send(obj);
});//ok

/* register a user endpoint with specified encryption keys */
app.post(`/${endpoint_info['register']}`, async (req, res) => {
  //apply rate limits
  // const rate_limit_results = ip_limits(req.ip)
  // if(rate_limit_results.success == false){
  //   return res.status(429).json({ message: rate_limit_results.message});
  // }
  const { user_temp_hash, encrypted_key } = req.body
  if(user_temp_hash == null || encrypted_key == null || user_temp_hash == '' || encrypted_key == ''){
    res.send(JSON.stringify({ message: 'Invalid args', success:false }));
    return;
  }
  try{
    const obj = await register_user_encryption_key(user_temp_hash, encrypted_key, req.ip)
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    res.send(string_obj);
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string' , success:false}));
  }
});//ok ----

/* enpoint for loading traffic stats */
app.get(`/${endpoint_info['traffic_stats']}/:filter_time/:privacy_signature`, async (req, res) => {
  const { filter_time, privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  if(filter_time == null || isNaN(filter_time) || parseInt(filter_time) <= 0){
    res.send(JSON.stringify({ message: 'Invalid filter time', success:false }));
    return;
  }

  const files = fs.existsSync('./backup_data/') ? fs.readdirSync('./backup_data/') : []
  const log_files = fs.existsSync('./logs/') ? fs.readdirSync('./logs/') : []
  const files_obj = { 'data':files, 'log_data':log_files }
  const e5_data = {}
  data['e'].forEach(e5 => {
    e5_data[e5] = {'reorgs': data[e5]['reorgs'].reverse().slice(0, 35).reverse()}
  });

  try{
    const history_data = await get_traffic_stats_history(filter_time)
    const access_info = await get_all_login_access_time_info()
    var obj = {
      'memory_stats': history_data.selected_cold_storage_memory_stat_obj,
      'request_stats': history_data.selected_cold_storage_request_stat_obj,
      'access_info':access_info,
      'reorgs':e5_data,
      'files':files_obj,
      success:true
    }

    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/traffic_stats')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string' , success:false}));
  }
  
});//ok ----

/* enpoint for loading trends */
app.post(`/${endpoint_info['trends']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  const { start_time, end_time, keywords, filter_type, filter_languages, filter_states, filter_object_types } = await process_request_body(req.body)
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(start_time == null || isNaN(start_time) || end_time == null || isNaN(end_time) || keywords == null || filter_type == null || filter_languages == null || !Array.isArray(filter_languages) || filter_states == null || !Array.isArray(filter_states) || filter_object_types == null || !Array.isArray(filter_object_types)){
    res.send(JSON.stringify({ message: 'Invalid filter time', success:false }));
    return;
  }
  else if((parseInt(end_time) - parseInt(start_time)) < 10_000){
    res.send(JSON.stringify({ message: 'start time value cannot be greater than end time value', success:false }));
    return;
  }
  try{
    var obj = {
      'trends': await get_old_trends_history_data(start_time, end_time, keywords, filter_type, filter_languages, filter_states, filter_object_types),
      success:true
    }

    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/trends')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string' , success:false}));
  }
});

/* admin endpoint for booting a new E5 to be tracked by the node */
app.post(`/${endpoint_info['new_e5']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { backup_key, e5, e5_address, web3, web3_backups, first_block, iteration } = await process_request_body(req.body)

    if(e5 == null || e5 == '' || backup_key == null || backup_key == ''){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }

    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key' , success:false}));
      return;
    }

    if(e5_address == null || e5_address == ''){
      res.send(JSON.stringify({ message: 'An E5 address needs to be specified.', success:false }));
      return;
    }

    if(web3 == null || web3 == ''){
      res.send(JSON.stringify({ message: 'The web3 provider needs to be specified', success:false }));
      return;
    }

    if(web3_backups == null){
      res.send(JSON.stringify({ message: 'You need to provide backup rpcs for your new e5 incase the default stops working', success:false }));
      return;
    }

    if(first_block == null || first_block == 0 || isNaN(first_block)){
      res.send(JSON.stringify({ message: `The first block value cannot be 0 or null. It should be the block that the E5 was deployed in.`, success:false }));
      return;
    }

    if(iteration == null || iteration == '' || iteration == 0 || isNaN(iteration)){
      res.send(JSON.stringify({ message: `The block iteration needs to be specified.`, success:false }));
      return;
    }

    if(data['e'].includes(e5)){
      res.send(JSON.stringify({ message: `The E5 already exists.`, success:false }));
      return;
    }

    var contract_addresses = await get_e5_contracts_from_address(web3, e5_address, first_block)
    if(contract_addresses.length != 7){
      res.send(JSON.stringify({ message: `The E5 address specified is invalid`, success:false }));
      return;
    }

    var status = await test_provider(web3, e5, e5_address, first_block)
    if(status == false){
      //bad provider
      res.send(JSON.stringify({ message: 'That provider is unavailable to use with the E5', success:false }));
      return;
    }

    data[e5] = {'addresses':contract_addresses, 'web3':[web3], 'url':0, 'first_block':first_block, 'current_block':{}, 'iteration':iteration}

    web3_backups.forEach(backup_link => {
      data[e5]['web3'].push(backup_link)
    });

    add_new_e5_to_event_data(e5)
    data['e'].push(e5)

    var obj = {message:`The new E5 '${e5}' has been added to the node successfully.`, success:true}
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok ----

/* enpoint for updating the node's provider for a specified E5 */
app.post(`/${endpoint_info['update_provider']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { new_provider, backup_key, e5, new_providers } = await process_request_body(req.body)

    if(new_provider == null || new_provider == '' || new_providers == null || backup_key == null || backup_key == '' || e5 == null || e5 == ''){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }

    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
      return;
    }

    if(!data['e'].includes(e5)){
      res.send(JSON.stringify({ message: 'Requested E5 not being tracked', success:false }));
      return;
    }

    var status = await test_provider(new_provider, e5, data[e5]['addresses'][0], data[e5]['first_block'])
    if(status == false){
      //bad provider
      res.send(JSON.stringify({ message: 'That provider is unavailable to use with the E5', success:false }));
      return;
    }else{
      const new_web3 = [new_provider]
      new_providers.forEach(provider => {
        new_web3.push(provider)
      });
      data[e5]['web3'] = new_web3
      if(data[e5]['url'] == null){
        data[e5]['url'] = 0
      }

      var obj = {message:`Web3 provider for ${e5} updated to '${new_provider}' successfully.`, success:true}
      var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      res.send(await encrypt_call_result(string_obj, registered_users_key));
    }
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok -------

/* endpoint for updating the node's gateway provider for E5 data. */
app.post(`/${endpoint_info['update_content_gateway']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { new_provider, backup_key } = await process_request_body(req.body)
    if(new_provider == null || new_provider == '' || backup_key == null || backup_key == ''){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }
    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
      return;
    }
    if(!new_provider.includes('cid')){
      res.send(JSON.stringify({ message: `That gateway provider is invalid. You need to specify a url that contains the keyword 'cid'.`, success:false }));
      return;
    }

    var test_result = await test_gateway(new_provider)
    if(test_result == false){
      res.send(JSON.stringify({ message: 'That gateway is invalid or unavailable.' , success:false}));
      return;
    }else{
      data['custom_gateway'] = new_provider
      var obj = {message:`Custom gateway updated to '${new_provider}' successfully.`, success:true}
      var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      res.send(await encrypt_call_result(string_obj, registered_users_key));
    }
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok ----

/* admin endpoint for removing tracked data for a specified E5 */
app.post(`/${endpoint_info['delete_e5']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { e5, backup_key } = await process_request_body(req.body)
    if(!data['e'].includes(e5)){
      res.send(JSON.stringify({ message: `That E5 doesn't exist.` , success:false}));
      return;
    }
    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
      return;
    }

    if(e5 == 'E25'){
      res.send(JSON.stringify({ message: `You can't delete E25` , success: false}));
      return;
    }

    var index = data['e'].indexOf(e5)
    data['e'].splice(index, 1)
    data[e5] = null

    var obj = {message:`The E5 '${e5}' has been removed from the node successfully.`, success:true}
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok ----

/* admin endpoint for manually backing up your nodes data */
app.post(`/${endpoint_info['backup']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { backup_key } = await process_request_body(req.body)
    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
      return;
    }
    var success_obj = await store_back_up_of_data()
    if(success_obj.success == true){
      var obj = {message:`Data backed up successfully.`, 'backup_file_name':success_obj.backup_name, success:true}
      var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      res.send(await encrypt_call_result(string_obj, registered_users_key));
    }else{
      res.send(JSON.stringify({ message: 'Failed to Back up data.', success:false }));
    }
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok ------

/* admin endpoint for restoring the node to a backed up version */
app.post(`/${endpoint_info['restore']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { backup_key, file_name, data_key, should_restore_key } = await process_request_body(req.body)
    if(file_name == null || file_name == '' || backup_key == null || backup_key == '' || data_key == null || data_key == ''){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }

    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
      return;
    }
    const success = await restore_backed_up_data_from_storage(file_name, data_key, backup_key, should_restore_key)
    if(success == true){
      var obj = {message:`Backup restoration of ${file_name} successful.`, success:true}
      var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      res.send(await encrypt_call_result(string_obj, registered_users_key));
    }else{
      var obj = {message:`Backup restoration of ${file_name} unsuccessful. Please ensure the file was not corrupted and the back up key is valid`, success:false}
      var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      res.send(string_obj);
    }
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok ------

/* admin endpoint for updating the iteration value for a specified E5 and its corresponding chain */
app.post(`/${endpoint_info['update_iteration']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { new_iteration, e5, backup_key } = await process_request_body(req.body)
    if(new_iteration == null || new_iteration == '' || backup_key == null || backup_key == ''){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }

    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
      return;
    }

    if(data[e5] == null){
      res.send(JSON.stringify({ message: 'That E5 does not exist', success:false }));
      return;
    }

    if(isNaN(new_iteration)){
      res.send(JSON.stringify({ message: 'That iteration value is invalid.', success:false }));
      return;
    }

    data[e5]['iteration'] = new_iteration
    var obj = {message:`Iteration for ${e5} updated to '${new_iteration}' successfully.`, success:true}
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok ------

/* admin endpoint for booting the entire node with the required app_key */
app.post(`/${endpoint_info['boot']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { new_beacon_chain_link, backup_key } = await process_request_body(req.body)
    if(new_beacon_chain_link == null || new_beacon_chain_link == '' || backup_key == null || backup_key == ''){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }
    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
      return;
    }
    beacon_chain_link = new_beacon_chain_link
    var obj = {message:`Node booted successfully.`, success:true}
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok ------

/* admin endpoint for booting the node's storage services for paid users */
app.post(`/${endpoint_info['boot_storage']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { backup_key,/*  max_capacity, */ max_buyable_capacity, target_account_e5, price_per_megabyte, target_storage_purchase_recipient_account, unlimited_basic_storage, free_default_storage, target_storage_recipient_accounts, target_minimum_balance_amounts, target_storage_space_unit_denomination_multiplier, target_storage_streaming_multiplier } = await process_request_body(req.body);
  // var available_space = await get_maximum_available_disk_space()
  
  if(backup_key == null || backup_key == '' /* || isNaN(max_capacity) */ || isNaN(max_buyable_capacity) || price_per_megabyte == null || /* target_account_e5 == null || target_account_e5 == '' || isNaN(target_storage_purchase_recipient_account) || */ unlimited_basic_storage == null || target_storage_recipient_accounts == null || target_minimum_balance_amounts == null || target_storage_space_unit_denomination_multiplier == null || target_storage_streaming_multiplier == null){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else if(data['key'] !== backup_key){
    res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
    return;
  }
  // else if(max_capacity > available_space){
  //   res.send(JSON.stringify({ message: 'You dont have enough disk space for that specified max_capacity', success:false }));
  //   return;
  // }

  else if(data['max_buyable_capacity'] !== 0 || data['target_account_e5'] !== ''){
    res.send(JSON.stringify({ message: 'Storage already booted in node.', success:false }));
    return;
  }
  else{
    try{
      Object.keys(target_storage_recipient_accounts).forEach(focused_e5 => {
        if(!data['e'].includes(focused_e5)){
          res.send(JSON.stringify({ message: `${focused_e5} is not being watched.`, success:false }));
          return;
        }
      });
    }catch(e){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }
    // data['file_data_capacity'] = max_capacity
    const default_e5_key = Object.keys(target_storage_recipient_accounts)[0]
    data['max_buyable_capacity'] = max_buyable_capacity
    data['price_per_megabyte'] = price_per_megabyte
    data['target_account_e5'] = default_e5_key
    data['target_storage_purchase_recipient_account'] = target_storage_recipient_accounts[default_e5_key]
    data['storage_boot_time'] = await get_e5_chain_time(target_account_e5)
    data['unlimited_basic_storage'] = unlimited_basic_storage
    if(free_default_storage != null && !isNaN(free_default_storage)){
      data['free_default_storage'] = free_default_storage
    }
    data['target_storage_recipient_accounts'] = target_storage_recipient_accounts
    data['target_minimum_balance_amounts'] = target_minimum_balance_amounts
    data['target_storage_space_unit_denomination_multiplier'] = target_storage_space_unit_denomination_multiplier
    data['target_storage_streaming_multiplier'] = target_storage_streaming_multiplier

    res.send(await encrypt_call_result(JSON.stringify({ message: `node configured with a maximum buyable capacity of ${max_buyable_capacity} mbs.`, success:true }), registered_users_key));
  }
});//ok -------

/* admin endpoint for reconfiguring the storage settings for the node's storage services */
app.post(`/${endpoint_info['reconfigure_storage']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { backup_key, key, value, e5 } = await process_request_body(req.body);
  if(backup_key == null || backup_key == '' || key == null || key == '' || value == null){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else if(data['key'] !== backup_key){
    res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
    return;
  }
  
  const accepted_keys = ['max_buyable_capacity', 'price_per_megabyte', 'unlimited_basic_storage', 'free_default_storage', 'hash_data_request_limit', 'event_data_request_limit', 'block_mod', 'block_record_sync_time_limit', 'ip_request_time_limit', 'target_storage_space_unit_denomination_multiplier', 'target_storage_streaming_multiplier']
  
  if(!accepted_keys.includes(key)){
    res.send(JSON.stringify({ message: 'Invalid modify targets', success:false }));
    return;
  }
  else{
    if(key == 'price_per_megabyte'){
      data['price_per_megabyte'] = value.price_per_megabyte
      data['target_storage_recipient_accounts'] = value.target_storage_recipient_accounts
      data['target_minimum_balance_amounts'] = value.target_minimum_balance_amounts
    }else{
      data[key] = value
    }
    res.send(await encrypt_call_result(JSON.stringify({ message: `node reconfigured with the specified parameter '${key}' to the speicified value`, success:true }), registered_users_key));
  }
});//ok -----

/* endpoint for storing files in the storage service for the node */
app.post(`/${endpoint_info['store_files']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { signature_data, signature, file_datas, file_types, e5 } = await process_request_body(req.body);
  if(signature_data == null || signature_data == '' || signature == null || signature == '' || file_datas == null || file_types == null || !is_all_file_type_ok(file_types) || e5 == null || e5 == ''){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else if(file_datas.length == 0){
    res.send(JSON.stringify({ message: 'You need to speicify some files to store', success:false }));
    return;
  }
  else if(data['max_buyable_capacity'] == 0){
    res.send(JSON.stringify({ message: 'Storage on this node is disabeld', success:false }));
    return;
  }
  else if(!data['e'].includes(e5)){
    res.send(JSON.stringify({ message: `That E5 is not being watched.`, success:false }));
    return;
  }
  else{
    var storage_data = await fetch_accounts_available_storage(signature_data, signature, e5)
    var binaries = get_file_binaries(file_datas)
    var space_utilized = get_length_of_binary_files_in_mbs(binaries)
    if(storage_data.available_space < space_utilized){
      res.send(JSON.stringify({ message: 'Insufficient storage acquired for speficied account.', success:false }));
      return;
    }
    // else if(space_utilized > 35){
    //   res.send(JSON.stringify({ message: 'Youll need to stream each file individually', success:false }));
    //   return;
    // }
    else{
      data['storage_data'][storage_data.account.toString()]['utilized_space'] += space_utilized
      data['storage_data'][storage_data.account.toString()]['files'] ++;
      data['metrics']['total_files_stored']++
      data['metrics']['total_space_utilized']+= space_utilized
      var success = await store_files_in_storage(binaries, file_types, file_datas, storage_data.account)
      
      if(success == null){
        res.send(JSON.stringify({ message: 'Files stored Unsucessfully, internal server error', success:false }));
      }else{
        record_file_data(success, binaries, storage_data.account, file_types)
        if(data['storage_data'][storage_data.account.toString()]['uploaded_files'] == null){
          data['storage_data'][storage_data.account.toString()]['uploaded_files'] = []
        }
        success.forEach(file => {
          data['storage_data'][storage_data.account.toString()]['uploaded_files'].push(file)
        });
        record_request('/store_files')
        res.send(await encrypt_call_result(JSON.stringify({ message: 'Files stored Successfully', files: success, success:true }), registered_users_key));
      }
    }
  }
});//ok -----

/* reserve a right to stream a file into storage */
app.post(`/${endpoint_info['reserve_upload']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { signature_data, signature, file_length, file_type, upload_extension, e5 } = await process_request_body(req.body);
  if(signature_data == null || signature_data == '' || signature == null || signature == '' || file_length == null || isNaN(file_length) || file_type == null || !is_all_file_type_ok([file_type]) || e5 == null || e5 == ''){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else if(file_length <= 0){
    res.send(JSON.stringify({ message: 'You need to speicify the length of the file', success:false }));
    return;
  }
  else if(data['max_buyable_capacity'] == 0){
    res.send(JSON.stringify({ message: 'Storage on this node is disabeld', success:false }));
    return;
  }
  else if(!data['e'].includes(e5)){
    res.send(JSON.stringify({ message: `That E5 is not being watched.`, success:false }));
    return;
  }
  else if(req.ip == null){
    res.send(JSON.stringify({ message: `Ip address required for reserving upload`, success:false }));
    return;
  }
  else{
    var storage_data = await fetch_accounts_available_storage(signature_data, signature, e5)
    if((storage_data.available_space * (1024 * 1024)) < file_length){
      res.send(JSON.stringify({ message: 'Insufficient storage acquired for speficied account.', success:false }));
      return;
    }
    else{
      const expiry = Date.now() + (1000 * 60 * 60 * 24 * 3)/* 3 days */
      data['upload_reservations'][upload_extension] = {'length':file_length, 'type':file_type, 'expiry':expiry, 'account':storage_data.account.toString(), 'aborted':false, 'ip_address':req.ip}
      record_request('/reserve_upload')
      res.send(
        await encrypt_call_result(
          JSON.stringify({ message: 'reservation successful.', extension: upload_extension, success:true }), registered_users_key
        )
      );
    }
  }
});//ok -----

/* stream data into a file under a specified reservation */
app.post(`/${endpoint_info['upload']}/:extension/:privacy_signature`, async (req, res) => {
  const { extension, privacy_signature, registered_user, registered_users_key} = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  if(extension == null || extension == ''){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }else{
    var reservation_data = data['upload_reservations'][extension]
    if(reservation_data == null){
      res.send(JSON.stringify({ message: 'Reservation doesnt exist.', success:false }));
      return;
    }
    else if(Date.now() > reservation_data['expiry']){
      res.send(JSON.stringify({ message: 'Reservation already expired.', success:false }));
      return;
    }
    else if(reservation_data['aborted'] == true){
      res.send(JSON.stringify({ message: 'Reservation is invalid, please make another reservation.', success:false }));
      return;
    }
    else if(reservation_data['ip_address'] != req.ip){
      res.send(JSON.stringify({ message: 'Only the ip address that made the reservation can stream the upload', success:false }));
      return;
    }
    else{
      let receivedBytes = 0;
      const filePath = `storage_data/${extension}.${reservation_data['type']}`;
      var dir = './storage_data'
      if (!fs.existsSync(dir)){
        fs.mkdirSync(dir);
      }
      const writeStream = fs.createWriteStream(filePath);
      const target_length = reservation_data['length']
      const account = reservation_data['account']

      req.on("data", (chunk) => {
        receivedBytes += chunk.length;
        data['storage_data'][account]['utilized_space'] += (chunk.length / (1024 * 1024))
        data['metrics']['total_space_utilized']+= (chunk.length / (1024 * 1024))
        if(receivedBytes > target_length || data['storage_data'][account]['utilized_space'] > data['storage_data'][account]['acquired_space']){
          console.log("Upload exceeded limit! Aborting...");
          req.destroy(); // Close the connection
          writeStream.destroy();
          res.send(JSON.stringify({ message: 'Upload exceeded reserved space.', success:false }));
        }else{
          // console.log(`Received: ${receivedBytes} bytes`);
        }
      });

      writeStream.on("finish", () => {
        console.log("Upload complete!");
        data['storage_data'][account]['files'] ++;
        data['metrics']['total_files_stored']++
        
        data['uploaded_files_data'][extension] = {'size': (receivedBytes/(1024 * 1024)), 'owner':account, 'time':Date.now(), 'extension':reservation_data['type']}
        if(data['storage_data'][account]['uploaded_files'] == null){
          data['storage_data'][account]['uploaded_files'] = []
        }
        data['storage_data'][account]['uploaded_files'].push(extension)

        data['upload_reservations'][extension]['aborted'] = true;
        record_request('/upload')
        res.send(JSON.stringify({ message: 'Upload Successful.', success:true }));
      });

      writeStream.on("error", (err) => {
        console.error("Error writing file:", err);
        res.send(JSON.stringify({ message: 'Upload Failed.', success:false }));
      });

      req.pipe(writeStream);
    }
    
  }
})//ok -----

/* endpoint for obtaining the storage space utilized by an account */
app.get(`/${endpoint_info['account_storage_data']}/:account/:address/:privacy_signature`, async (req, res) => {
  const { privacy_signature, account, address, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  if(account == '' || account == null || address == '' || address == null){
    res.send(JSON.stringify({ message: 'Please specify an account', success:false }));
    return;
  }else{
    var payment_data = data['storage_data'][account.toString()]
    var free_default_storage_consumed = data['free_default_storage_addresses'][address] || false;
    if(payment_data == null){
      res.send(JSON.stringify({ message: 'That account does not exist in this node.', success:false }));
    }else{
      res.send(await encrypt_call_result(JSON.stringify({ message: 'Account found.', account: payment_data, free_default_storage_consumed: free_default_storage_consumed, success:true }), registered_users_key));
    }
    record_request('/account_storage_data')
  }
});//ok -----

/* endpoint for streaming a file stored in the node. */
app.get(`/${endpoint_info['stream_file']}/:content_type/:file/:privacy_signature`, async (req, res) => {
  const { file, content_type, privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  const final_content_type = get_final_content_type(content_type)
  if(file == '' || file == null || content_type == '' || content_type == null){
    res.send(JSON.stringify({ message: 'Please specify a file to stream and content type', success:false }));
    return;
  }
  else if(final_content_type == null){
    res.send(JSON.stringify({ message: 'Please specify a valid content type', success:false }));
    return;
  }
  else if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(data['uploaded_files_data'][file] == null){
    res.send(JSON.stringify({ message: `The file ${file} does not exist`, success:false }));
    return;
  }
  else if(data['uploaded_files_data'][file]['deleted'] == true){
    res.send(JSON.stringify({ message: 'The file was deleted', success:false }));
    return;
  }
  else if(!is_file_ok_to_stream(file)){
    res.send(JSON.stringify({ message: `The file has not been renewed`, success:false }));
    return;
  }
  else{
    const filePath = `storage_data/${file}.${content_type}`
    const stats = fs.statSync(filePath);
    // const fileSize = stats.size;
    const fileSize = data['uploaded_files_data'][file]['size'] * (1024 * 1024)

    const ip = registered_user;
    const now = Date.now();
    var should_count_view = true
    var should_count_stream = true

    var stream_proportion_target = 0.35

    if(ip != null){
      if(ipAccessTimestamps[ip+file] == null){
        ipAccessTimestamps[ip+file] = { 'time': now, 'bytes': 0, 'view_counted':false }
      }
      else{
        ipAccessTimestamps[ip+file]['time'] = now
      }

      if(ipAccessTimestamps[ip+file]['bytes'] >= fileSize){
        should_count_stream = false
      }
    }else{
      should_count_view = false
      should_count_stream = false
    }
    
    const range = req.headers.range;
    if (range) {
      const [start, end] = range
        .replace(/bytes=/, '')
        .split('-')
        .map(Number);
      
      const chunkStart = start || 0;
      const chunkEnd = end || fileSize - 1;

      const stream = fs.createReadStream(filePath, {
        start: chunkStart,
        end: chunkEnd,
      });

      stream.on('data', (chunk) => {
        if(should_count_stream == true){
          record_stream_event(file, chunk.length, ip)
        }
        if(should_count_view == true){
          const streamed_proportion = ipAccessTimestamps[ip+file]['bytes'] / fileSize
          if(ipAccessTimestamps[ip+file]['view_counted'] == false && streamed_proportion >= stream_proportion_target){
            ipAccessTimestamps[ip+file]['view_counted'] = true
            record_view_event(file)
          }
        }
      });

      res.writeHead(206, {
        'Content-Range': `bytes ${chunkStart}-${chunkEnd}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkEnd - chunkStart + 1,
        'Content-Type': final_content_type,
      });

      stream.pipe(res);
      record_request('/stream_file')
    }
    else{
      if(should_count_stream == true){
        record_stream_event(file, fileSize, ip)
      }
      if(should_count_view == true && !ipAccessTimestamps[ip+file]['view_counted']){
        record_view_event(file)
        ipAccessTimestamps[ip+file]['view_counted'] = true;
      }

      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': final_content_type,
      });
      fs.createReadStream(filePath).pipe(res);
      record_request('/stream_file')
    }

  }
});//ok -----

/* endpoint for storing basic E5 run data. */
app.post(`/${endpoint_info['store_data']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { signature_data, signature, file_datas } = await process_request_body(req.body);
  if(signature_data == null || signature_data == '' || signature == null || signature == '' || file_datas == null){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else if(file_datas.length == 0){
    res.send(JSON.stringify({ message: 'You need to speicify some files to store', success:false }));
    return;
  }
  // else if(data['max_buyable_capacity'] == 0){
  //   res.send(JSON.stringify({ message: 'Storage on this node is disabeld', success:false }));
  //   return;
  // }
  else if(!is_basic_data_upload_size_valid(file_datas)){
    res.send(JSON.stringify({ message: 'One of the data objects has an invalid size', success:false }));
    return;
  }
  else if(file_datas.length > 1024){
    res.send(JSON.stringify({ message: 'Too many files!', success:false }));
    return;
  }
  else{
    var success = await store_objects_in_node(file_datas);
    if(success == null){
      res.send(JSON.stringify({ message: 'Files stored Unsucessfully, internal server error', success:false }));
    }else{
      record_request('/store_data')
      res.send(
        await encrypt_call_result(
          JSON.stringify({ message: 'Files stored Successfully', files: success, success:true }), registered_users_key
        )
      );
    }
  }
});//ok -----

/* returns the view count for a given file */
app.post(`/${endpoint_info['streams']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { files } = await process_request_body(req.body);
  if(files == null || files.length == 0){
    res.send(JSON.stringify({ message: 'Please speficy an array of file names.', success:false }));
    return;
  }

  try{
    const return_views_data = get_file_views(files)
    const return_streams_data = await get_data_streams_for_files(files)
    const file_renewal_data = get_file_renewal_data(files)
    const file_status = get_files_statuses(files)
    var return_obj = { message: 'Search successful.', renewal_years: file_renewal_data, file_status, views:return_views_data , streams: return_streams_data, success:true }
    var string_obj = JSON.stringify(return_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/streams')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), success:false }));
    return;
  }
});//ok ----

/* endpoint for fetching itransfers with a specified identifier */
app.get(`/${endpoint_info['itransfers']}`, async (req, res) => {
  const { identifier, account, recipient, e5 } = req.query;
  //apply rate limits
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  if(identifier == null || identifier == ''){
    res.send(JSON.stringify({ message: 'Please speficy an identifier', success:false }));
    return;
  }
  if(recipient == null){
    res.send(JSON.stringify({ message: 'Please speficy the recipient of the iTransfer', success:false }));
    return;
  }
  const used_account = account == null ? '' : account
  const used_e5 = e5 == null ? 'E25' : e5

  if(!data['e'].includes(used_e5)){
    res.send(JSON.stringify({ message: 'The E5 youve specified is invalid.', success:false }));
    return;
  }

  /* 1: iTransfer, 2: Bill */
  var itransfer_data = await get_iTransfer_data(identifier, used_account, recipient, used_e5, 1/* iTransfer */)

  var return_obj = { message: 'Search successful.', payment_data: itransfer_data, success:true }
  var string_obj = JSON.stringify(return_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
  record_request('/iTransfers')
  res.send(string_obj);
  /* 
    {
      21_123_456 (block_number):{
        1002 (account_number):[
          { exchange: 3, amount: 50000, sender:1002, receiver:1112 },
          { exchange: 5, amount: 60000, sender:1002, receiver:1112 },
        ],
        1005 (account_number):[
          { exchange: 3, amount: 50000, sender:1005, receiver:1112 },
          { exchange: 5, amount: 60000, sender:1005, receiver:1112 },
        ],
        ...
      },
      ...
    }
  */
});

/* endpoint for fetching bill payment data with a specified identifier */
app.get(`/${endpoint_info['bill_payments']}`, async (req, res) => {
  //identifier, account, recipient, requested_e5, type
  //apply rate limits
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  const { identifier, account, recipient, e5 } = req.query;
  if(identifier == null || identifier == ''){
    res.send(JSON.stringify({ message: 'Please speficy an identifier', success:false }));
    return;
  }
  if(recipient == null){
    res.send(JSON.stringify({ message: 'Please speficy the recipient of the bill payments', success:false }));
    return;
  }
  if(account == null){
    res.send(JSON.stringify({ message: 'Please speficy the targeted account that received the bill', success:false }));
    return;
  }
  const used_e5 = e5 == null ? 'E25' : e5
  
  if(!data['e'].includes(used_e5)){
    res.send(JSON.stringify({ message: 'The E5 youve specified is invalid.', success:false }));
    return;
  }

  /* 1: iTransfer, 2: Bill */
  var itransfer_data = await get_iTransfer_data(identifier, account, recipient, used_e5, 2/* Bill */)

  var return_obj = { message: 'Search successful.', payment_data: itransfer_data, success:true }
  var string_obj = JSON.stringify(return_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
  record_request('/bill_payments')
  res.send(string_obj);
  /* 
    {
      21_123_456 (block_number):{
        1002 (account_number):[
          { exchange: 3, amount: 50000, sender:1002, receiver:1112 },
          { exchange: 5, amount: 60000, sender:1002, receiver:1112 },
        ],
        1005 (account_number):[
          { exchange: 3, amount: 50000, sender:1005, receiver:1112 },
          { exchange: 5, amount: 60000, sender:1005, receiver:1112 },
        ],
        ...
      },
      ...
    }
  */
});

/* endpoint for checking the subscription payment information for a specified account */
app.get(`/${endpoint_info['subscription']}`, async (req, res) => {
  const subscription = req.query.object_id;
  const e5 = req.query.e5
  const signature_data = req.query.data;
  const signature = req.query.signature
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  try{
    if(e5 == null || e5 == '' || subscription == null || signature_data == null || signature_data == '' || signature == null || signature == ''){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }
    if(!data['e'].includes(e5)){
      res.send(JSON.stringify({ message: 'That E5 is not being tracked by the node.', success:false }));
      return;
    }
    if(object_types[e5][subscription] != 33/* 33(subscription_object) */){
      res.send(JSON.stringify({ message: 'That object id is not a subscription object.', success:false }));
      return;
    }

    var return_data = await get_subscription_payment_information(e5, signature_data, subscription, signature)
    if(return_data == null){
      res.send(JSON.stringify({ message: 'The data or signature is invalid.', success:false}));
      return;
    }else{
      var string_obj = JSON.stringify(return_data, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      record_request('/subscription')
      res.send(string_obj);
    }
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }

});//ok

/* endpoint for calculating and tallying consensus info for a specified poll */
app.post(`/${endpoint_info['count_votes']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  try{
    const { static_poll_data, poll_id, file_objects, poll_e5 } = await process_request_body(req.body);
    if(!data['e'].includes(poll_e5)){
      res.send(JSON.stringify({ message: 'The poll e5 value provided is invalid', success:false }));
      return;
    }
    if(isNaN(poll_id)){
      res.send(JSON.stringify({ message: 'The poll id value provided is invalid', success:false }));
      return;
    }
    var success_obj = await calculate_poll_results(static_poll_data, poll_id, file_objects, poll_e5)
    if(success_obj.success == true){
      var obj = {message:`Vote counted successfully.`, results: success_obj.results, success: true}
      var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      record_request('/count_votes')
      res.send(await encrypt_call_result(string_obj, registered_users_key));
    }else{
      res.send(JSON.stringify({ message: success_obj.message, success:false, error:success_obj.error}));
    }
  }catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong.', success:false, error: e }));
  }
});//ok -----

/* endpoint for calculating income stream datapoints for subscription payments */
app.post(`/${endpoint_info['subscription_income_stream_datapoints']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { subscription_object, steps, filter_value, token_name_data } = await process_request_body(req.body);
  if(subscription_object == null || steps == null || filter_value == null || isNaN(steps) || isNaN(filter_value) || token_name_data == null ){
    res.send(JSON.stringify({ message: 'Invalid arg strings', success:false }));
    return;
  }
  
  try{
    var object_data = await calculate_income_stream_data_points(subscription_object, steps, filter_value, token_name_data)
    if(object_data.success == false){
      res.send(JSON.stringify({ message: 'Something went wrong', error: object_data.reason, success:false }));
      return;
    }else{
      var return_obj = { message: 'Calculation successful.', data: object_data.object_data, success:true }
      var string_obj = JSON.stringify(return_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      record_request('/subscription_income_stream_datapoints')
      res.send(await encrypt_call_result(string_obj, registered_users_key));
    }
  }catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), success:false }));
    return;
  }
});//ok -----

/* endpoint for calculating payout information for the creators in a creator group */
app.post(`/${endpoint_info['creator_group_payouts']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { subscription_objects, steps, filter_value, file_view_data } = await process_request_body(req.body);
  if(subscription_objects == null || subscription_objects.length == 0 || steps == null || filter_value == null || isNaN(steps) || isNaN(filter_value) || file_view_data == null || file_view_data.length == 0){
    res.send(JSON.stringify({ message: 'Invalid arg strings', success:false }));
    return;
  }
  
  try{
    var object_data = await calculate_income_stream_for_multiple_subscriptions(subscription_objects, steps, filter_value, file_view_data)
    if(object_data.success == false){
      res.send(JSON.stringify({ message: 'Something went wrong', error: object_data.reason, success:false }));
      return;
    }else{
      var return_obj = { message: 'Calculation successful.', data: object_data.object_data, success:true }
      var string_obj = JSON.stringify(return_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      record_request('/creator_group_payouts')
      res.send(await encrypt_call_result(string_obj, registered_users_key));
    }
  }catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.stack, success:false }));
    return;
  }
});

/* endpoint for deleting an uploaded file from the node permanently */
app.post(`/${endpoint_info['delete_files']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { signature_data, signature, file, e5,  } = await process_request_body(req.body);
  if(file == null && signature_data == null || signature_data == '' || signature == null || signature == '' || e5 == null || e5 == ''){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else if(!data['e'].includes(e5)){
    res.send(JSON.stringify({ message: `That E5 is not being watched.`, success:false }));
    return;
  }
  else if(data['uploaded_files_data'][file]['deleted'] == true){
    res.send(JSON.stringify({ message: `That file was already deleted.`, success:false }));
    return;
  }

  try{
    const storage_data = await fetch_accounts_available_storage(signature_data, signature, e5)
    if(data['uploaded_files_data'][file]['owner'] != storage_data.account.toString()){
      res.send(JSON.stringify({ message: `Youre not the author of that file`, success:false }));
      return;
    }
    else{
      delete_accounts_file(file)
      var return_obj = { message: 'Delete complete.',  success:true }
      var string_obj = JSON.stringify(return_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
      record_request('/delete_file')
      res.send(await encrypt_call_result(string_obj, registered_users_key));
    }
  }
  catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), success:false }));
    return;
  }
});//ok ----

/* endpoint for streaming the log file stored in the node. */
app.get(`/${endpoint_info['stream_logs']}/:file/:backup_key/:privacy_signature`, async (req, res) => {
  const { file, backup_key, privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(file == '' || file == null || !file.endsWith('.log')){
    res.send(JSON.stringify({ message: 'Please specify a valid file to stream', success:false }));
    return;
  }
  else if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(data['key'] !== backup_key){
    res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
    return;
  }
  else if(!check_if_error_log_file_exists(`${file}`)){
    res.send(JSON.stringify({ message: 'File does not exist', success:false }));
    return;
  }
  else{
    const filePath = `logs/${file}`
    const stats = fs.statSync(filePath);
    const fileSize = stats.size;
    const ip = req.ip;
    const final_content_type = 'text/plain'

    if(ip != null){
      const range = req.headers.range;
      if (range) {
        const [start, end] = range
          .replace(/bytes=/, '')
          .split('-')
          .map(Number);
        
        const chunkStart = start || 0;
        const chunkEnd = end || fileSize - 1;

        const stream = fs.createReadStream(filePath, {
          start: chunkStart,
          end: chunkEnd,
        });

        res.writeHead(206, {
          'Content-Range': `bytes ${chunkStart}-${chunkEnd}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkEnd - chunkStart + 1,
          'Content-Type': final_content_type,
        });

        stream.pipe(res);
      }
      else{
        res.writeHead(200, {
          'Content-Length': fileSize,
          'Content-Type': final_content_type,
        });
        fs.createReadStream(filePath).pipe(res);
      }
    }
  }
});//ok ----

/* endpoint for updating the nodes https certificates */
app.post(`/${endpoint_info['update_certificates']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { backup_key } = await process_request_body(req.body);
  if(backup_key == null || backup_key == '' || data['key'] !== backup_key){
    res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
    return;
  }
  const is_root = process.getuid || process.getuid();
  if(is_root == null){
    res.send(JSON.stringify({ message: 'Endpoint only available for Linux/macOS systems', success:false }));
    return;
  }

  const server_file_name = path.basename(require.main.filename)
  const final_renew_script =  'sudo certbot renew';
  const final_restart_script = `sudo pm2 restart ${server_file_name}`;

  try{
    exec(final_renew_script, (error, stdout, stderr) => {
      if (error) {
        res.send(JSON.stringify({ message: `Something went wrong`, error: error.message, success:false }));
        return;
      }

      exec(`openssl x509 -enddate -noout -in ${CERTIFICATE_RESOURCE}`, (err, stdout) => {
        if (err){
          res.send(JSON.stringify({ message: `Something went wrong`, error: err.message, success:false }));
          return;
        }
        const expiry = stdout.trim().split('=')[1];
        const expiry_time = new Date(expiry).getTime()
        
        // Restart server using PM2
        exec(final_restart_script, (restartError, restartStdout, restartStderr) => {
          if (restartError) {
            res.send(JSON.stringify({ message: `Something went wrong with the restart`, error: restartError.message, success:false }));
            return;
          }
          var return_obj = { message: 'Certificate renewal successful.', restartStdout: restartStdout, stdout: stdout, expiry_time: expiry_time, success:true }
          res.send(JSON.stringify(return_obj));
        });
      });
    });
  }
  catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), success:false }));
    return;
  }
});//LEGACY

/* endpoint for updating and restarting the node */
app.post(`/${endpoint_info['update_nodes']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { backup_key, file_datas, file_names, commands } = await process_request_body(req.body);
  if(file_datas == null || file_names == null || backup_key == null || backup_key == '' || commands == null){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else if(file_datas.length == 0){
    res.send(JSON.stringify({ message: 'You need to speicify some script files to write', success:false }));
    return;
  }
  else if(file_datas.length != file_names.length){
    res.send(JSON.stringify({ message: 'The script files and the file names dont match', success:false }));
    return;
  }
  else if(data['key'] !== backup_key){
    res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
    return;
  }
  else if(!are_all_script_names_vaid(file_names)){
    res.send(JSON.stringify({ message: 'Invalid file names', success:false }));
    return;
  }
  else if(!are_executions_valid(commands)){
    res.send(JSON.stringify({ message: 'Invalid executions passed. You can only run package manager commands.', success:false }));
    return;
  }
  else if(ENPOINT_UPDATES_ENABLED == false){
    res.send(JSON.stringify({ message: 'Over the air updates disabled', success:false }));
    return;
  }
  const is_root = process.getuid || process.getuid();
  if(is_root == null){
    res.send(JSON.stringify({ message: 'Endpoint only available for Linux/macOS systems', success:false }));
    return;
  }
  const server_file_name = path.basename(require.main.filename)
  const final_restart_script = `sudo pm2 restart ${server_file_name}`
  const temp_id = Date.now()+'temp_';
  try{
    var binaries = get_file_binaries(file_datas)
    const success = await store_temp_node_files_in_storage(binaries, file_names, temp_id)
    if(success == false){
      res.send(JSON.stringify({ message: 'Something went wrong while writing temp files', success:false }));
      return;
    }
    const check_success = await test_temp_node_files_in_storage(file_names)
    if(check_success == false){
      res.send(JSON.stringify({ message: 'Something went wrong while validating temp files', success:false }));
      return;
    }
    const copy_success = await copy_temp_node_files_in_storage(file_names, temp_id)
    if(copy_success == false){
      res.send(JSON.stringify({ message: 'Something went wrong while copying temp files', success:false }));
      return;
    }
    const delete_success = await delete_temp_node_files_in_storage(file_names, temp_id)
    if(delete_success == false){
      res.send(JSON.stringify({ message: 'Something went wrong while deleting temp files', success:false }));
      return;
    }
    const executions_success = await run_pre_executions(commands)
    if(executions_success == false){
      res.send(JSON.stringify({ message: 'Something went wrong while deleting temp files', success:false }));
      return;
    }

    // Restart server using PM2
    exec(final_restart_script, (restartError, restartStdout, restartStderr) => {
      if (restartError) {
        res.send(JSON.stringify({ message: `Something went wrong with the restart`, error: restartError.message, success:false }));
        return;
      }
      var return_obj = { message: 'Server update successful.', restartStdout: restartStdout, success:true }
      res.send(JSON.stringify(return_obj));
    });
  }
  catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), success:false }));
    return;
  }
});

/* endpoint for posting e5 runs */
app.post(`/${endpoint_info['run_transaction']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { e5, rawTransaction } = await process_request_body(req.body);
  if(e5 == null || rawTransaction == null){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  if(!data['e'].includes(e5)){
    res.send(JSON.stringify({ message: 'That e5 doesnt exist', success:false }));
    return;
  }
  
  try{
    const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);

    web3.eth.sendSignedTransaction(rawTransaction).on('receipt', async (receipt) => {
      record_request('/run_transaction')
      res.send(await encrypt_call_result(JSON.stringify({ message: 'Transaction complete', receipt: receipt, success:true }), registered_users_key));
    })
    .on('error', (error) => {
      record_request('/run_transaction')
      res.send(JSON.stringify({ message: 'Something went wrong', error: error.message, success:false }));
    });
  }
  catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), success:false }));
  }
});

/* endpoint for running contract calls */
app.post(`/${endpoint_info['run_contract_call']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { e5, contract_id, function_name, parameters } = await process_request_body(req.body);
  if(e5 == null || contract_id == null || function_name == null || parameters == null || !Array.isArray(parameters)){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  if(!data['e'].includes(e5)){
    res.send(JSON.stringify({ message: 'That e5 doesnt exist', success:false }));
    return;
  }
  
  try{
    const web3 = data[e5]['url'] != null ? new Web3(data[e5]['web3'][data[e5]['url']]): new Web3(data[e5]['web3']);
    const { abi, address } = get_contract_abi_and_address_from_id(contract_id, e5)
    const focused_contract = new web3.eth.Contract(abi, address);
    const return_data = await focused_contract.methods[function_name](...parameters).call();
    
    record_request('/run_contract_call')
    res.send(await encrypt_call_result(JSON.stringify({ message: 'Call complete', return_data: return_data, success:true }), registered_users_key));
  }
  catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), success:false }));
  }
});

/* endpoint for obtaining the price info for specified tokens */
app.get(`/${endpoint_info['token_price']}`, async (req, res) => {
  const { token_ids, from, to } = JSON.parse(req.query.arg_string)

  /*
    example:
    token_ids ---> ['E25:10032', 'E25:54039', 'E35:22019', 'E25:100293']
    
    //invalid values wont be processed
  */
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  try{
    if(token_ids == null || !Array.isArray(token_ids) || isNaN(from) || isNaN(to)){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }
    else if(token_ids.length > 100){
      res.send(JSON.stringify({ message: 'You can only check up to 100 tokens', success:false }));
      return;
    }
    const return_data = await calculate_price_info_for_specified_tokens(token_ids, from, to)
    const string_obj = JSON.stringify(return_data, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/token_price')
    res.send(string_obj);
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }

});//ok----

/* endpoint for pre-fetching app launch data */
app.post(`/${endpoint_info['pre_launch_fetch']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { event_fetches, target_address, indexing_hash, max_post_bulk_load_count, known_hashes, specific_e5s_targeted, launch_state } = await process_request_body(req.body);
  if(event_fetches == null || target_address == null || indexing_hash == null || isNaN(max_post_bulk_load_count) || !Array.isArray(event_fetches) || known_hashes == null || !Array.isArray(specific_e5s_targeted) || launch_state == null){
    res.send(JSON.stringify({ message: 'Invalid arg strings', success:false }));
    return;
  }

  try{
    var { hash_data, all_return_data } = await process_app_launch_data(event_fetches, target_address, indexing_hash, max_post_bulk_load_count, known_hashes, specific_e5s_targeted, launch_state)
    var return_obj = { message: 'App launch fetch successful.', hash_data, all_return_data, success:true }

    var string_obj = JSON.stringify(return_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/pre_launch_fetch')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), stack: e.stack, success:false }));
    return;
  }
});//ok----

/* endpoint for fetching app section object data */
app.post(`/${endpoint_info['pre_fetch_object_data']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const { created_object_events_mapping, item_type, max_post_bulk_load_count, known_hashes, specific_e5s_targeted} = await process_request_body(req.body);
  if(created_object_events_mapping == null || isNaN(item_type) || isNaN(max_post_bulk_load_count) || known_hashes == null || !Array.isArray(specific_e5s_targeted)){
    res.send(JSON.stringify({ message: 'Invalid arg strings', success:false }));
    return;
  }

  try{
    const all_return_data = await get_objects_metadata(created_object_events_mapping, item_type, max_post_bulk_load_count, known_hashes, specific_e5s_targeted)
    const return_obj = { message: 'App object fetch successful.', all_return_data, success:true }

    const string_obj = JSON.stringify(return_obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/pre_fetch_object_data')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }catch(e){
    res.send(JSON.stringify({ message: 'Something went wrong', error: e.toString(), success:false }));
    return;
  }
});//ok-------

/* fetch socket data from a specified set of targets */
app.get(`/${endpoint_info['socket_data_fetch']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }

  const arg_string = await decrypt_secure_data(req.query.arg_string, registered_users_key)
  const { targets, filter_end_time, filter_tags, filter_authors, filter_recipients, all_tags_present, channeling, target_e5, target_lan, target_state, size_limit_in_kbs, filter_start_time, filter_type } = JSON.parse(arg_string)

  if(targets == null || !Array.isArray(targets) || isNaN(filter_end_time) || !Array.isArray(filter_tags) || !Array.isArray(filter_authors) || !Array.isArray(filter_recipients) || !Array.isArray(all_tags_present) || channeling == null || target_e5 == null || target_lan == null || target_state == null || isNaN(size_limit_in_kbs) || isNaN(filter_start_time) || filter_end_time > filter_start_time){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else{
    const target_data = await get_socket_data(targets, filter_end_time, filter_tags, filter_authors, filter_recipients, all_tags_present, channeling, target_e5, target_lan, target_state, size_limit_in_kbs, filter_start_time, filter_type);
    record_request('/socket_data_fetch')
    res.send(
      await encrypt_call_result(
        JSON.stringify({ message: 'socket_data_fetch request processed Successfully', target_data: target_data, success:true }), registered_users_key
      )
    );
  }
});//ok--------

/* fetch socket data from a specified set of targets */
app.get(`/${endpoint_info['accounts_in_room']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  const arg_string = await decrypt_secure_data(req.query.arg_string, registered_users_key)
  const { account_ids, room_id } = JSON.parse(arg_string)
  if(!Array.isArray(account_ids)){
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
    return;
  }
  else{
    const return_object = {}
    account_ids.forEach(account_id => {
      return_object[account_id] = rooms[room_id] == null ? false : rooms[room_id].includes(account_id)
    });

    return_object['participant_count'] = rooms[room_id] == null ? 0 : rooms[room_id].length
    
    record_request('/accounts_in_room')
    res.send(
      await encrypt_call_result(
        JSON.stringify({ message: 'Account lookup successful', return_object: return_object, success:true }), registered_users_key
      )
    );
  }
});//ok------

/* endpoint for fetching coin and external currencies data */
app.get(`/${endpoint_info['coin_and_externals_data']}`, async (req, res) => {
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  try{
    const return_data = {
      'fees_object': data['fees_object'], 
      'exchange_rates': data['exchange_rates'],
      'coin_chart_info': data['coin_chart_info'],
      'ether_usage_chart_info': data['ether_usage_chart_info'],
    }
    const string_obj = JSON.stringify(return_data, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/coin_and_externals_data')
    res.send(string_obj);
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok-----

/* endpoint for sending a signature request to a specified target */
app.post(`/${endpoint_info['send_signature_request']}`, async (req, res) => {
  const { target_account_id, target_e5, signature_data, target_webhook_url, sender_account, sender_account_e5, signature_request_id } = req.body
  /*
    REQUEST:
    const signature_request = {
      'target_account_id' -> the account set to receive the signature request 
      'target_e5' -> the target account id's e5
      'signature_data' -> the data thats to be used for the signature
      'target_webhook_url' -> the url that will be called (POST Call) by the user when sending your requested singature.
      'sender_account' -> the account that is requesting the signature 
      'sender_account_e5' -> the account's e5 that is requesting the singature
      'signature_request_id'  -> a unique identifier used to identify the signature request being processed.
    }

    RESPONSE:
    const signature_response = {
      'sender_account' -> the account that was sent the signature request
      'sender_account_e5' -> the accounts e5 
      'sender_address' -> the accounts address
      'signature' -> the signature created from the requested data (signature_data)
      'target_address' -> the address of the account that requested the signature
      'signature_request_id' -> the unique identifier for the signature request
      'signature_response_id' -> a unique identifier for the signature response
      'time' -> the time of the response
    }
    
    While it would make more sense to implement webhooks here and send the responses from the  indexer, Ive opted to instead take the more direct route for fulfilling signature requests. This way, less mediators are involved and less resources are consumed on the indexer's side. While I dont really expect this to remain this way in the future (especially with the future implementation of the indexer layers feature), its a good place to start.
  */
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  else if(isNaN(target_account_id) || !data['e'].includes(target_e5) || isNaN(sender_account) ||
   !data['e'].includes(sender_account_e5) || signature_data == null || signature_data == '' ||
    !isValidURL(target_webhook_url) || signature_request_id == null || signature_request_id ==
    '' || parseInt(target_account_id) < 1001 || parseInt(sender_account) < 1001 || 
    target_account_id.toString().includes('.') || sender_account.toString().includes('.')){
    res.status(404).send(JSON.stringify({ message: 'Invalid body arguments', success:false }));
    return;
  }
  try{
    if(target_account_id+target_e5 == sender_account+sender_account_e5){
      res.status(404).send(JSON.stringify({ message: 'You cant send a signature request to yourself.', success:false }));
      return;
    }
    
    const success_broadcasting = await send_signature_request_to_target(target_account_id, target_e5, signature_data, target_webhook_url, sender_account, sender_account_e5, signature_request_id)

    if(success_broadcasting == false){
      res.status(404).send(JSON.stringify({ message: 'One of the specified accounts does not exist.', success:false }));
      return;
    }

    const string_obj = JSON.stringify({ message: 'Signature request sent successfully.',
    success:true })
    record_request('/send_signature_request')
    res.send(string_obj);
  }catch(e){
    console.log(e)
    res.status(500).send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }

});

/* endpoint for broadcasting pre-purchase transactions from outside e */
app.post(`/${endpoint_info['send_prepurchase_transaction']}`, async (req, res) => {
  const { amount, contract_id, contract_e5, note, sender_address, transaction_id, signature } = req.body
  const isEthereumAddress = (input) => /^0x[a-fA-F0-9]{40}$/.test(input);
  /*
    amount<int> --->  the amount of credits your spending 
    contract_id<int> ---> the id of the pre-purchase contract that created the credits.
    contract_e5 ---> the e5 of the pre-purchase contract
    note ---> an optinally attached identifier for identifying the transaction.
    sender_address ---> the address thats initiating the transaction.
    transaction_id ---> an id to identify the transaction. 
    signature ---> a signature signing the data containing the parameters for the transaction (amount, contract_id, contract_e5, note, sender_address, transaction_id). Make sure not to change the datatypes otherwise the transaction will fail to verify.
    
  */
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  else if(
    isNaN(amount) || 
    !data['e'].includes(contract_e5) || 
    isNaN(contract_id) ||  
    sender_address == null || 
    sender_address == '' ||
    transaction_id == null ||
    transaction_id == '' ||
    signature == null ||
    signature == '' ||
    note == null ||
    note.toString().length > 65 ||
    transaction_id.toString().length > 65 ||
    contract_id.toString().includes('.') ||
    !isEthereumAddress(sender_address)
  ){
    res.status(404).send(JSON.stringify({ message: 'Invalid body arguments', success:false }));
    return;
  }
  try{
    const success_broadcasting = await emit_prepurchase_transaction(amount, contract_id, contract_e5, note, sender_address, transaction_id, signature)

    if(success_broadcasting == false){
      res.status(404).send(JSON.stringify({ message: 'The transaction failed. Check your parameters and try again.', success:false }));
      return;
    }

    const string_obj = JSON.stringify({ message: 'Transaction broadcasted successfully.',
    success:true })
    record_request('/send_prepurchase_transaction')
    res.send(string_obj);
  }catch(e){
    console.log(e)
    res.status(500).send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }

});

/* endpoint for returning price data associated with specific tags */
app.post(`/${endpoint_info['tag_prices']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  const { start_time, end_time, keywords, filter_type, filter_languages, filter_states, filter_e5s } = await process_request_body(req.body)
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(start_time == null || isNaN(start_time) || end_time == null || isNaN(end_time) || keywords == null || filter_type == null || filter_languages == null || !Array.isArray(filter_languages) || filter_states == null || !Array.isArray(filter_states) || filter_e5s == null || !Array.isArray(filter_e5s)){
    res.send(JSON.stringify({ message: 'Invalid params', success:false }));
    return;
  }
  else if((parseInt(end_time) - parseInt(start_time)) < 10_000){
    res.send(JSON.stringify({ message: 'start time value cannot be greater than end time value', success:false }));
    return;
  }
  try{
    var obj = {
      'price_data': await get_old_tag_price_history_data(start_time, end_time, keywords, filter_type, filter_languages, filter_states, filter_e5s),
      success:true
    }

    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/tag_prices')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string' , success:false}));
  }
});//ok-----

/* endpoint for returning users obligation data */
app.post(`/${endpoint_info['user_obligations']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  const { start_time, end_time, filter_addresses, filter_contracts, obligation_fulfiller_account_ids, generate_metadata } = await process_request_body(req.body)
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(start_time == null || isNaN(start_time) || end_time == null || isNaN(end_time) || 
  !Array.isArray(filter_addresses) || !Array.isArray(filter_contracts) || !Array.isArray(obligation_fulfiller_account_ids)){
    res.send(JSON.stringify({ message: 'Invalid params', success:false }));
    return;
  }
  else if((parseInt(end_time) - parseInt(start_time)) < 10_000){
    res.send(JSON.stringify({ message: 'start time value cannot be greater than end time value', success:false }));
    return;
  }
  try{
    const obj = {
      'obligations_data': await get_accounts_obligation_history_data(start_time, end_time, filter_addresses, filter_contracts, obligation_fulfiller_account_ids),
      success:true
    }

    if(generate_metadata == true){
      obj['metadata'] = process_obligation_data_for_contract_into_metrics_info(obj['obligations_data']);
    }

    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/user_obligations')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string' , success:false}));
  }
});//ok-----

/* endpoint for returning socket data during synchronization process */
app.get(`/${endpoint_info['sync_socket_data']}`, async (req, res) => {
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  try{
    const { filter_end_time, filter_start_time } = JSON.parse(req.query.arg_string)
    if(filter_start_time - filter_end_time > 1000*60*60*24*5){
      res.send(JSON.stringify({ message: 'Invalid filter args', success:false }));
      return;
    }
    const sync_socket_data = await get_sync_socket_data(filter_end_time, filter_start_time);
    const trends_data = await get_old_trends_history_data(filter_end_time, filter_start_time, [], '', [], [], [])
    const return_data = { 'data': sync_socket_data, 'trends_data':trends_data }
    const string_obj = JSON.stringify(return_data, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/sync_socket_data')
    res.send(string_obj);
  }catch(e){
    console.log(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok-----

/* endpoint for returning users vote weights */
app.post(`/${endpoint_info['user_vote_weight']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  const { static_poll_data, e5_account_ids } = await process_request_body(req.body)
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(static_poll_data == null || e5_account_ids == null || !Array.isArray(e5_account_ids)){
    res.send(JSON.stringify({ message: 'Invalid params', success:false }));
    return;
  }
  try{
    const obj = {
      'weights': await mock_fetch_voter_account_weights(static_poll_data, e5_account_ids),
      success:true
    }

    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/user_vote_weight')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string' , success:false}));
  }
});

/* endpoint for setting user notification subscriptions */
app.post(`/${endpoint_info['save_subscription']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  const { subscription, account_address, action } = await process_request_body(req.body)
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(subscription == null || account_address == null || (action != 'set' && action != 'delete')){
    res.send(JSON.stringify({ message: 'Invalid params', success:false }));
    return;
  }
  try{
    if(action == 'set'){
      registered_notification_subscriptions[account_address] = subscription;
    }else{
      delete registered_notification_subscriptions[account_address]
    }
    const obj = {
      'message': 'registered user for service worker notifications',
      success:true
    }
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/save_subscription')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string' , success:false}));
  }
});//ok-----

/* endpoint for manually restoring indexer to specific block height and resynching */
app.post(`/${endpoint_info['resync']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const { block, e5, backup_key } = await process_request_body(req.body)
    if(isNaN(block) || !data['e'].includes(e5)){
      res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
      return;
    }
    if(data['key'] !== backup_key){
      res.send(JSON.stringify({ message: 'Invalid back-up key', success:false }));
      return;
    }
    const success = await perform_manual_resync(block, e5)
    
    var obj = success == true ? { message:`Node reset. Resync will begin shortly.`, success } : { message:`Something went wrong. Perhaps your requested block was invalid?`, success }
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});

/* endpoint for returning event data, similar to 'events' endpoint */
app.post(`/${endpoint_info['events_post']}/:privacy_signature`, async (req, res) => {
  try{
    const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
    if(!await is_privacy_signature_valid(privacy_signature)){
      res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
      return;
    }
    const limit = data['event_data_request_limit'];
    const arg_obj = await process_request_body(req.body)
    const requests = arg_obj.requests
    const load_limit = (arg_obj.load_limit == null || isNaN(arg_obj.load_limit)) ? 1_000_000_000 : parseInt(arg_obj.load_limit)
    var p = arg_obj.p
    var known = arg_obj.known
    
    var filtered_events_array = []
    var block_heights = []
    if(requests.length > limit){
      res.send((JSON.stringify({ message: 'request count exceeded limit', success:false })));
      return;
    }
    for(var i=0; i<requests.length; i++){
      var requested_e5 = requests[i]['requested_e5']
      var requested_contract = requests[i]['requested_contract']
      var requested_event_id = requests[i]['requested_event_id']
      var filter = requests[i]['filter']
      var from_filter = requests[i]['from_filter']

      var filtered_events = await filter_events(requested_e5, requested_contract, requested_event_id, filter, from_filter)
      filtered_events_array.push(filtered_events.slice(0, load_limit))
      var block_id = data[requested_e5]['current_block'][requested_contract+requested_event_id]
      block_heights.push(block_id)
    }

    var item_data = p != null ? (p == 'comment' ? await load_comment_data(filtered_events_array, known) : await load_object_data(filtered_events_array, known)) : {}
    
    var obj = {'data':filtered_events_array, 'hash_data':item_data, 'block_heights':block_heights, success:true}
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/events_post')
    return res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', success:false }));
  }
});//ok-----

/* translate data in bulk using background python translation service */
app.post(`/${endpoint_info['bulk_translate']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  const { payload, direction } = await process_request_body(req.body)
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(payload == null || !Array.isArray(payload) || (direction != 'from_en' && direction != 'to_en')){
    res.send(JSON.stringify({ message: 'Invalid params', success:false }));
    return;
  }
  try{
    const results = await begin_translation_work(payload, direction)
    const obj = {
      message: 'translation performed successfully',
      data: results,
      success:true
    }
    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/bulk_translate')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: e.message, stack: e.stack , success:false}));
  }
});//ok-----

/* fetch contract obligation information and total transacted amounts */
app.post(`/${endpoint_info['contract_obligation_info']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature, registered_user, registered_users_key } = await process_request_params(req.params, req.ip);
  const { contract_e5_id, deadline_date_time } = await process_request_body(req.body)

  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Invalid signature', success:false }));
    return;
  }
  else if(contract_e5_id == null || deadline_date_time == null){
    res.send(JSON.stringify({ message: 'Invalid params', success:false }));
    return;
  }

  try{
    const obj = {
      'contract_obligation_info': await load_contract_obligation_general_info(contract_e5_id, deadline_date_time),
      success:true
    }

    var string_obj = JSON.stringify(obj, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    record_request('/contract_obligation_info')
    res.send(await encrypt_call_result(string_obj, registered_users_key));
  }
  catch(e){
    log_error(e)
    res.send(JSON.stringify({ message: 'Invalid arg string', error: e.toString() , success:false}));
  }
});//ok-----

/* endpoint for loading roots and basic server info */
app.get(`/${endpoint_info['root_data']}/:privacy_signature`, async (req, res) => {
  const { privacy_signature } = req.params
  if(!await is_privacy_signature_valid(privacy_signature)){
    res.send(JSON.stringify({ message: 'Node online', b: sync_block_number, success:true }))
  }
  else{
    res.send(JSON.stringify({ message: 'Node online', b: sync_block_number, success:true, directory: endpoint_info }))
  }
});//ok-----

/* endpoint for fetching the pre-purchase transactions for a given address */
app.get(`/${endpoint_info['get_address_prepurchase_balance']}`, async (req, res) => {
  const { contract_id, contract_e5, address } = req.query
  const isEthereumAddress = (input) => /^0x[a-fA-F0-9]{40}$/.test(input);
  const rate_limit_results = ip_limits(req.ip)
  if(rate_limit_results.success == false){
    return res.status(429).json({ message: rate_limit_results.message});
  }
  else if(
    !data['e'].includes(contract_e5) || 
    isNaN(contract_id) ||  
    address == null || 
    address == '' ||
    contract_id.toString().includes('.') ||
    !isEthereumAddress(address)
  ){
    res.send(JSON.stringify({ message: 'Invalid body arguments', success:false }));
    return;
  }
  try{
    const { balance, logs, error, stack } = await fetch_prepurchase_balance(contract_id, contract_e5, address)
    const json_object = { message: 'Query successful', balance: balance, logs: logs, error, stack,
    success:true }

    record_request('/get_address_prepurchase_balance')
    res.json(json_object);
  }
  catch(e){
    logg(e)
    res.send(JSON.stringify({ message: 'something went wrong', error: e.toString(), stack: e.stack, success:false }));
  }

});//ok-----




app.use((req, res, next) => {
  let bytesSent = 0;
  let bytesReceived = 0;

  // Count incoming request data
  req.on('data', chunk => {
    bytesReceived += chunk.length;
  });

  const origWrite = res.write;
  const origEnd = res.end;

  res.write = function (chunk, ...args) {
    if (chunk) {
      bytesSent += chunk.length;
    }
    return origWrite.call(this, chunk, ...args);
  };

  res.end = function (chunk, ...args) {
    if (chunk) {
      bytesSent += chunk.length;
    }
    // Log this request/response traffic
    trafficHistory.push({ time: Date.now(), sent: bytesSent, received: bytesReceived });
    return origEnd.call(this, chunk, ...args);
  };

  next();
});

app.use((req, res, next) => staticHandler(req, res, next)
);

app.use(async (req, res, next) => {
  if (req.method !== 'GET' || !current.dir) return next();
  if (!path.extname(req.path)) return next(); // routes like /about go to the SPA fallback

  const rel = path.posix.normalize(req.path);
  const dir = current.dir;
  const target = path.join(dir, rel);
  if (!target.startsWith(dir)) return next();

  try {
    if (!inflight.has(target)) {
      inflight.set(
        target,
        fetchOrigin(rel, { optional: true })
          .then(async (buf) => { if (buf) await writeFileDeep(dir, rel, buf); return !!buf; })
          .finally(() => inflight.delete(target))
      );
    }
    if (await inflight.get(target)) return res.sendFile(target);
  } catch (err) {
    console.error('Fallback fetch failed:', rel, err.message);
  }
  res.sendStatus(404);
});



/* endpoint for loading e */
app.get('/', (req, res) => {
  if (!current.dir) return res.status(503).send('Site not loaded yet');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(current.dir, 'index.html'));
});









const when_server_started = () => {
  start_up_time = Date.now()
  // var key = 'eeeee'+makeid(32)+'eeeee'
  var key = SECRET
  data['key'] = key
  console.log('')
  console.log('------------------------e----------------------------')
  // console.log(key)
  console.log('------------------------e----------------------------')
  console.log('')
  console.log(`Back-ups for the node's data are stored periodically. Make sure to keep that nitro key safe incase you need to reboot the node.`)
  console.log('')
  console.log('')
  console.log('')

  get_list_of_server_files_and_auto_backup()
  record_https_certificate_info()
  record_public_key_for_use()  

  setTimeout(function() {
    log_error({stack: `~~~~~~~~~~~~~~~~~~~~ Node rebooted on ${new Date(start_up_time)} ~~~~~~~~~~~~~~~~~~~~`});
    set_up_file_watch_times()
    set_up_ssh_login_requests()
    load_events_for_all_e5s()
    start_background_socket_sync()
    boot();
    update_webapp_proposal_data()
    data['key'] = key
  }, (10 * 1000));
}

async function when_server_killed(){
  await store_back_up_of_data()
  process.exit(0);
}




// const options = {
//   key: fs.readFileSync(`${PRIVATE_KEY_RESOURCE}`), 
//   cert: fs.readFileSync(`${CERTIFICATE_RESOURCE}`)
//   // set the directory for the keys and cerificates your using here
// };




// Start server
const server = createServer(app);
// const server = https.createServer(options, app)
const server_io = new Server(server, {
  cors: { origin: '*' } ,
  pingInterval: 30_000,
  pingTimeout: 60_000,
});





server_io.on('connection', socket => {
  /* 
    you might think that using a Redis adapter here is a good idea but ive elected to keep things like this to maintain a decentralized system. I mean, its all well and good until the adapter itself goes offline for some reason (since its just another server), then the entire system goes offline in the process.
  */

  /* register user in current node */
  socket.on('register', async ({userId, signature, signature_data, privacy_signature, e5}) => {
    if(!await is_socket_privacy_signature_valid(privacy_signature, e5, signature, signature_data, userId)){
      socket.emit('register_status', { success: false, time: Date.now(), reason: 'invalid privacy signature', userId });
    }else{
      socket.userId = userId;
      const existing_user_target = connected_users.get(userId)
      if(existing_user_target != null){
        if(connected_users_sub_sockets[userId] == null){
          connected_users_sub_sockets[userId] = {}
        }
        connected_users_sub_sockets[userId][socket.id] = socket
      }
      connected_users.set(userId, socket);
      socket.emit('register_status', { success: true, time: Date.now(), reason: 'signature accepted', userId });
    }
  });

  /* send message to another account in indexer or across network */
  socket.on('send_message', async ({ to, message, target, object_hash, secondary_target }) => {
    /*
      message structure:
      {
        type: str
        author: str,
        recipient: str,
        tags: arr<str>,
        channeling: str,
        e5: str,
        lan: str,
        state: str,
        data: str
      }
    */
    const tx_size = get_object_size_in_kbs(message)
    const is_emit_valid = is_users_transaction_valid(socket.userId)
    if(socket.userId == null || tx_size > 24 || !is_emit_valid || !is_message_valid_if_pre_purchase(message)){
      console.log('send_message', 'transaction not valid.', tx_size, is_emit_valid)
      return;
    }
    const is_signature_valid = await is_message_app_signature_valid(message)
    if(!is_signature_valid || !is_message_time_valid(message)) return;
    if(message.author_address != socket.userId) return;

    socket.emit('send_message', { from: socket.userId, message, target, object_hash });
    const user_target = connected_users.get(to);
    if (user_target) {
      user_target.emit('send_message', { from: socket.userId, message, target, object_hash });
      if(connected_users_sub_sockets[socket.userId] != null){
        const socket_id_keys = Object.keys(connected_users_sub_sockets[socket.userId])
        socket_id_keys.forEach(socket_id => {
          if(user_target.id != socket_id){
            connected_users_sub_sockets[socket.userId][socket_id].emit('send_message', { from: socket.userId, message, target, object_hash });
          }
        });
      }
    }
    else {
      // Forward to other nodes
      const forward_id = makeid(35)
      Object.values(node_connection_map).forEach(nodeSocket => {
        nodeSocket.emit('forward_send_message', { to, message, forward_id: forward_id, target, object_hash, secondary_target, forward_origin: ENDPOINT_URL});
      });

      if(registered_notification_subscriptions[to] != null){
        const subscription = registered_notification_subscriptions[to];
        try{
          webpush.sendNotification(subscription, JSON.stringify(message));
        }catch(e){
          log_error(e)
        }
      }
    }
    console.log('send_message', 'record_socket_data_for_target')
    record_socket_data_for_target(target, message, object_hash);
    record_socket_data_for_target(secondary_target, message, object_hash);
  });

  /* when user is joining a chatroom */
  socket.on("join_chatroom", async (roomId) => {
    if(socket.userId == null || !is_users_transaction_valid(socket.userId)) return;
    // Initialize room if it doesn't exist
    if (!rooms[roomId]) {
      rooms[roomId] = [];
    }
    // Get existing users in the room
    const usersInRoom = rooms[roomId];
    // Join the room
    socket.join(roomId);
    // Notify existing users that a new user joined
    // They will initiate connections to the new user
    socket.to(roomId).emit("user_joined_chatroom", {userId: socket.userId, roomId});
    
    // Send existing users to the new joiner
    // They will wait for connection offers
    usersInRoom.forEach(userId => {
      socket.emit("user_in_chatroom", {userId, roomId});
    });
    // Add user to room tracking
    rooms[roomId].push(socket.userId);

    // Forward to other nodes
    const forward_id = makeid(35)
    Object.values(node_connection_map).forEach(nodeSocket => {
      nodeSocket.emit('forward_joined_chatroom', { roomId, userId: socket.userId, forward_id: forward_id, forward_origin: ENDPOINT_URL });
    });
  });

  /* when chatroom message is broadcasted */
  socket.on('chatroom_message', async ({ roomId, message, target, object_hash }) => {
    if(socket.userId == null || !is_users_transaction_valid(socket.userId) || !is_message_valid_if_pre_purchase(message) || get_object_size_in_kbs(message) > 24) return;

    const is_signature_valid = await is_message_app_signature_valid(message)
    if(!is_signature_valid || !is_message_time_valid(message)) return;
    if(message.author_address != socket.userId) return;

    socket.to(roomId).emit("chatroom_message", {userId: socket.userId, message, roomId, target, object_hash});
    record_socket_data_for_target(target, message, object_hash);
    record_object_tags_if_any(target, message)

    // Forward to other nodes
    const forward_id = makeid(35)
    Object.values(node_connection_map).forEach(nodeSocket => {
      nodeSocket.emit('forward_chatroom_message', { userId: socket.userId, roomId, message, forward_id: forward_id, target, object_hash, forward_origin: ENDPOINT_URL });
    });
  });


  //-----------------------------------CALLS----------------------------------------

  /* when user is joining a room */
  socket.on("join_room", async ({roomId}) => {
    if(socket.userId == null)return;
    // Initialize room if it doesn't exist
    if (!rooms[roomId]) {
      rooms[roomId] = [];
    }
    // Get existing users in the room
    const usersInRoom = rooms[roomId];
    // Join the room
    socket.join(roomId);
    // Notify existing users that a new user joined
    // They will initiate connections to the new user
    socket.to(roomId).emit("user_joined", {userId: socket.userId, roomId});
    
    // Send existing users to the new joiner
    // They will wait for connection offers
    usersInRoom.forEach(userId => {
      socket.emit("user_in_room", {userId, roomId});
    });
    // Add user to room tracking
    rooms[roomId].push(socket.userId);

    // Forward to other nodes
    const forward_id = makeid(35)
    Object.values(node_connection_map).forEach(nodeSocket => {
      nodeSocket.emit('forward_joined_room', { roomId, userId: socket.userId, forward_id: forward_id, forward_origin: ENDPOINT_URL });
    });
  });

  /* when signal is being sent */
  socket.on("signal", async ({ to, data, isInitiator }) => {
    if(socket.userId == null) return;
    const signalType = data.type || 'unknown';
    const target = connected_users.get(to);
    if(target){
      if (isInitiator && signalType === 'offer') {
        // This is an offer, send it as offer-received
        target.emit("offer_received", { from: socket.userId, signal: data });
        if(connected_users_sub_sockets[socket.userId] != null){
          const socket_id_keys = Object.keys(connected_users_sub_sockets[socket.userId])
          socket_id_keys.forEach(socket_id => {
            if(target.id != socket_id){
              connected_users_sub_sockets[socket.userId][socket_id].emit("offer_received", { from: socket.userId, signal: data });
            }
          });
        }
      } else {
        // This is an answer or other signal, relay normally
        target.emit("signal", { from: socket.userId, data });
        if(connected_users_sub_sockets[socket.userId] != null){
          const socket_id_keys = Object.keys(connected_users_sub_sockets[socket.userId])
          socket_id_keys.forEach(socket_id => {
            if(target.id != socket_id){
              connected_users_sub_sockets[socket.userId][socket_id].emit("signal", { from: socket.userId, data });
            }
          });
        }
      }
    }else{
      // Forward to other nodes
      const forward_id = makeid(35)
      Object.values(node_connection_map).forEach(nodeSocket => {
        nodeSocket.emit('forward_signal', { from: socket.userId, to, data, isInitiator, forward_id: forward_id, forward_origin: ENDPOINT_URL});
      });
    }
  });

  /* when room message is sent */
  socket.on('room_message', async ({ roomId, message, target, object_hash }) => {
    if(socket.userId == null || !is_message_valid_if_pre_purchase(message) || get_object_size_in_kbs(message) > 24) return;

    const is_signature_valid = await is_message_app_signature_valid(message)
    if(!is_signature_valid || !is_message_time_valid(message)) return;
    if(message.author_address != socket.userId) return;

    socket.to(roomId).emit("room_message", {userId: socket.userId, message, roomId, target});
    record_socket_data_for_target(target, message, object_hash);

    // Forward to other nodes
    const forward_id = makeid(35)
    Object.values(node_connection_map).forEach(nodeSocket => {
      nodeSocket.emit('forward_room_message', { userId: socket.userId, roomId, message, forward_id: forward_id, target, object_hash, forward_origin: ENDPOINT_URL });
    });
  });

  /* when user leaves room */
  socket.on('leave_room', (roomId) => {
    if(socket.userId == null) return;
    const index = rooms[roomId].indexOf(socket.userId);
    if (index !== -1) {
      rooms[roomId].splice(index, 1);
      // Notify others in the room
      socket.to(roomId).emit("user_left", {userId: socket.userId, roomId});
      // Forward to other nodes
      const forward_id = makeid(35)
      Object.values(node_connection_map).forEach(nodeSocket => {
        nodeSocket.emit('forward_user_left', { userId: socket.userId, roomId, forward_id: forward_id, forward_origin: ENDPOINT_URL });
      });
      // Clean up empty rooms
      if (rooms[roomId].length === 0) {
        delete rooms[roomId];
      }
    }
  });

  /* when socket is disconnected */
  socket.on('disconnect', () => {
    if(socket.userId == null) return;
    connected_users.delete(socket.userId);
    if(connected_users_sub_sockets[socket.userId] != null){
      const socket_id_keys = Object.keys(connected_users_sub_sockets[socket.userId])
      const selected_secondary_socket = connected_users_sub_sockets[socket.userId][socket_id_keys[0]]
      connected_users.set(socket.userId, selected_secondary_socket);
      delete connected_users_sub_sockets[socket.userId][socket_id_keys[0]]
    }
    // Remove user from all rooms
    Object.keys(rooms).forEach(roomId => {
      const index = rooms[roomId].indexOf(socket.userId);
      if (index !== -1) {
        rooms[roomId].splice(index, 1);
        // Notify others in the room
        socket.to(roomId).emit("user_left", {userId: socket.userId, roomId});
        // Forward to other nodes
        const forward_id = makeid(35)
        Object.values(node_connection_map).forEach(nodeSocket => {
          nodeSocket.emit('forward_user_left', { userId: socket.userId, roomId, forward_id: forward_id, forward_origin: ENDPOINT_URL });
        });
        // Clean up empty rooms
        if (rooms[roomId].length === 0) {
          delete rooms[roomId];
        }
      }
    });
  });


  socket.on('forward_send_message', handle_user_send_message);
  socket.on('forward_joined_room', handle_user_joined_room_message);
  socket.on('forward_signal', handle_signal_message);
  socket.on('forward_room_message', handle_room_message);
  socket.on('forward_user_left', handle_user_left_message);
  socket.on('forward_joined_chatroom', handle_user_joined_chatroom_message);
  socket.on('forward_chatroom_message', handle_chatroom_message);

  
});




// server.listen(HTTPS_PORT, when_server_started);
server.listen(3000, when_server_started);


setInterval(attempt_loading_failed_ecids, 53*60*1000)
setInterval(load_events_for_all_e5s, 2*60*1000);
setInterval(store_back_up_of_data, 2*60*60*1000);
setInterval(store_hashes_in_file_storage_if_memory_full, 2*60*1000);
setInterval(start_update_storage_payment_information, 2*60*1000);
setInterval(backup_event_data_if_large_enough, 2*60*1000)
setInterval(delete_old_backup_files, 2*60*60*1000)
setInterval(backup_stream_count_data_if_large_enough, 20*24*60*60*1000)
setInterval(reset_ip_access_timestamp_object, 5*60*60*1000)
setInterval(start_update_storage_renewal_payment_information, 2*60*1000)
setInterval(delete_unrenewed_files, 7*24*60*60*1000)
setInterval(clear_rate_limit_info, 5*60*1000)
setInterval(record_ram_rom_usage, 8*60*1000)
setInterval(delete_older_ram_rom_usage_stats, 20*24*60*60*1000)
setInterval(delete_older_request_stats, 20*24*60*60*1000)
setTimeout(update_logStream, milliseconds_till_midnight());
setInterval(write_block_number, 11*1000)
setInterval(stash_old_trends_in_cold_storage, 24*60*60*1000)
setInterval(trim_block_record_data, 3*24*60*60*1000)
setInterval(set_up_indexer_mesh_network, 5*60*1000)
setInterval(stash_old_socket_data_in_cold_storage, 2*60*60*1000)
setInterval(delete_old_forward_data, 60*60*1000)
setInterval(delete_old_transaction_id_data, 60*60*1000)
setInterval(update_coin_transaction_fees, 12*60*60*1000)
setInterval(update_tag_indexer_price_tracking_info, 12*60*1000)
setInterval(stash_old_tag_price_data_in_cold_storage, 14*24*60*60*1000)
// setInterval(stash_old_user_obligations_data_in_cold_storage, 20*24*60*60*1000)
setInterval(update_user_obligation_data, 23*60*1000)
setInterval(set_old_account_obligations_data_in_cold_storage, 20*24*60*60*1000)
setInterval(set_old_entry_file_pointers_data_in_cold_storage, 20*24*60*60*1000)
setInterval(delete_cached_file_data_if_too_large, 5*60*1000)
setInterval(update_chart_info_for_evm_traffic, 35*1000)
setInterval(clear_old_translated_objects, 5*60*1000)
setInterval(update_coin_ether_chart_info, 24*60*60*1000)
setInterval(update_webapp_proposal_data, 3*60*60*1000)
setInterval(track_version_hashes, 5*60*1000)


set_up_error_logs_filestream()
schedule_certificate_renewal()
set_up_indexer_mesh_network()
update_coin_transaction_fees()




// Catch termination signals
process.on('SIGINT', () => when_server_killed('SIGINT'));   // Ctrl+C
process.on('SIGTERM', () => when_server_killed('SIGTERM')); // kill
process.on('SIGHUP', () => when_server_killed('SIGHUP'));   // terminal closed

// Catch normal exit
process.on('exit', (code) => {
  console.log(`\nProcess exited with code: ${code}`);
});

process.on('uncaughtException', (err) => {
  log_error(err)
});